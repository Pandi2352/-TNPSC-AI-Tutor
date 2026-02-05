import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { SyllabusService } from '../syllabus/syllabus.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InterviewSession, InterviewSessionDocument } from './schemas/interview-session.schema';
import { Eli5Response, Eli5ResponseDocument } from './schemas/eli5-response.schema';
import { parseModelJsonArray, parseModelJsonObject } from './utils/json-response.util';
import { createHash } from 'crypto';

interface InterviewEvaluation {
    confidenceScore: number;
    contentScore: number;
    communicationScore: number;
    overallScore: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
}

interface InterviewTurnInput {
    question: string;
    answer: string;
    feedback: string;
}

@Injectable()
export class AiService {
    private genAI: GoogleGenerativeAI;
    private model: any;

    constructor(
        private configService: ConfigService,
        private syllabusService: SyllabusService,
        private analyticsService: AnalyticsService,
        @InjectModel(InterviewSession.name)
        private interviewSessionModel: Model<InterviewSessionDocument>,
        @InjectModel(Eli5Response.name)
        private eli5ResponseModel: Model<Eli5ResponseDocument>,
    ) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (apiKey) {
            this.genAI = new GoogleGenerativeAI(apiKey);
            this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        }
    }

    private getModel(config?: { apiKey?: string; modelName?: string }) {
        if (config?.apiKey) {
            const genAI = new GoogleGenerativeAI(config.apiKey);
            return genAI.getGenerativeModel({ model: config.modelName || 'gemini-1.5-flash' });
        }

        // If only model name is changed but using default key
        if (config?.modelName && this.genAI) {
            return this.genAI.getGenerativeModel({ model: config.modelName });
        }

        if (!this.model) {
            throw new Error('AI Service not configured: Missing default API Key and none provided in request.');
        }

        return this.model;
    }

    private clampScore(value: unknown, fallback: number): number {
        const numberValue = typeof value === 'number' ? value : Number(value);
        if (Number.isNaN(numberValue)) return fallback;
        return Math.max(0, Math.min(100, Math.round(numberValue)));
    }

    async generateSyllabusSkeleton(examName: string, config?: { apiKey?: string; modelName?: string }) {
        // ... (existing logic for skeleton but simpler prompt)
        const prompt = `
            Act as an official TNPSC Syllabus Commissioner. Generate the COMPLETE structure for the "${examName}" exam.
            
            CONTEXT:
            - If this is a Technical Post (e.g., Assistant Engineer, Accounts Officer), include specific technical/subject papers (e.g., Civil Engineering, Accountancy) as separate Subjects/Units.
            - If this is Group 1/2/4, follow the standard General Studies + Language structure.
            - If it includes "Main Written Examination", include descriptive papers (Paper-I, Paper-II etc.) as Subjects.
            
            Return ONLY a valid JSON object with the following structure:
            {
                "subjects": [
                    {
                        "name": "Subject/Unit Name (e.g., General Studies, Civil Engineering, Paper-I: Tamil Eligibility)",
                        "topics": [
                            {
                                "name": "Topic Name",
                                "summary": "Brief 1-sentence summary."
                            }
                        ]
                    }
                ]
            }
            
            STRICT RULES:
            1. Analyze the "${examName}" to determine the specific syllabus pattern (Degree vs SSLC, Technical vs General).
            2. Generate ALL relevant Papers/Subjects as top-level items.
            3. Each Subject must have 5-10 major topics (Units) if applicable.
            4. Be EXHAUSTIVE. Do not hallucinate, but strictly follow standard TNPSC patterns.
        `;

        // ... (call logic)
        try {
            const model = this.getModel(config);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            const parsed = parseModelJsonObject<{ subjects: unknown[] }>(text);
            if (!parsed?.subjects || !Array.isArray(parsed.subjects)) {
                throw new Error('Invalid JSON object for syllabus skeleton');
            }
            return parsed;
        } catch (e) {
            console.error('Skeleton gen failed', e);
            throw e;
        }
    }

    async generateTopicNotes(topicName: string, examName: string, config?: { apiKey?: string; modelName?: string }) {
        const prompt = `
            Act as a senior TNPSC Faculty. Write HIGHLY ELABORATE study notes for the topic "${topicName}" for the ${examName} exam.
            
            Return ONLY a valid JSON object:
            {
                "en": "Deep, exhaustive notes in English (>500 words). Use HTML (<h3>, <b>, <ul>, <li>, <table>). Include: Introduction, Key Concepts, Important Dates, Leaders/Personalities, Previous Year Questions Analysis.",
                "ta": "Deep, exhaustive notes in Tamil (>500 words). Academic standard.",
                "mix": "Clear Tanglish explanation (>500 words) for easy understanding."
            }
        `;

        try {
            const model = this.getModel(config);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            return parseModelJsonObject<{ en: string; ta: string; mix: string }>(text);
        } catch (e) {
            console.error(`Notes gen failed for ${topicName}`, e);
            return null;
        }
    }

    async explainLikeIm5(
        userId: string,
        topicName: string,
        sectionText: string,
        topicId?: string,
        language: string = 'en',
        analogyPreference?: string,
        config?: { apiKey?: string; modelName?: string }
    ) {
        if (!sectionText.trim()) {
            throw new BadRequestException('sectionText is required');
        }

        const supportedLanguage = ['en', 'ta', 'mix'].includes(language) ? language : 'en';
        const sectionHash = createHash('sha256').update(sectionText.trim()).digest('hex');
        const topicObjectId = topicId && Types.ObjectId.isValid(topicId) ? new Types.ObjectId(topicId) : undefined;

        const cached = await this.eli5ResponseModel.findOne({
            userId: new Types.ObjectId(userId),
            topicId: topicObjectId,
            language: supportedLanguage,
            sectionHash,
        }).sort({ updatedAt: -1 }).lean().exec();

        if (cached) {
            return {
                eli5: cached.eli5,
                analogyUsed: cached.analogyUsed,
                cached: true,
                responseId: cached._id,
            };
        }

        const prompt = `
            You are a TNPSC mentor who explains difficult concepts to school students.
            Rewrite the given content in very simple Tanglish.

            STRICT RULES:
            1. Keep it easy for beginners (short sentences, no jargon).
            2. Use one real-world analogy from Cinema, Farming, or Politics.
            3. Preserve critical facts (dates, names, definitions) if present.
            4. Tone must be friendly and confidence-building.

            Topic: ${topicName}
            Preferred Analogy: ${analogyPreference || 'Auto-pick from Cinema/Farming/Politics'}
            Original Content:
            ${sectionText}

            Return ONLY valid JSON:
            {
              "eli5": "Simple Tanglish explanation",
              "analogyUsed": "Cinema/Farming/Politics"
            }
        `;

        const model = this.getModel(config);
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const parsed = parseModelJsonObject<{ eli5?: string; analogyUsed?: string }>(text);

        const output = parsed?.eli5
            ? {
                eli5: parsed.eli5,
                analogyUsed: parsed.analogyUsed || 'Cinema/Farming/Politics',
            }
            : {
                eli5: text.trim(),
                analogyUsed: analogyPreference || 'Cinema/Farming/Politics',
            };

        const saved = await new this.eli5ResponseModel({
            userId: new Types.ObjectId(userId),
            topicId: topicObjectId,
            topicName,
            language: supportedLanguage,
            sectionHash,
            sectionText: sectionText.trim(),
            eli5: output.eli5,
            analogyUsed: output.analogyUsed,
            requestedAnalogy: analogyPreference,
        }).save();

        return {
            ...output,
            cached: false,
            responseId: saved._id,
        };
    }

    async getRevisionResponse(userId: string, topicId: string, userMessage: string, config?: { apiKey?: string; modelName?: string }) {
        const topic = await this.syllabusService.getTopicById(topicId);
        if (!topic) throw new Error('Topic not found');

        const stats = await this.analyticsService.getUserStats(userId);
        const topicStats = stats.find(s => s.topicId.toString() === topicId);

        // Get mistakes for this topic to customize the tutor
        const mistakes = await this.analyticsService.getMistakeNotebook(userId);
        const relevantMistakes = mistakes.filter(m => m.questionId && (m.questionId as any).topicId?.toString() === topicId);

        const systemPrompt = `
      You are an expert TNPSC (Tamil Nadu Public Service Commission) AI Tutor. 
      Your goal is to help students revise for Group 4 exams.
      
      Topic: ${topic.name}
      Context/Notes: ${topic.notes.en}
      
      Student Status for this topic:
      - Mastery Score: ${topicStats?.masteryScore || 0}%
      - Status: ${topicStats?.status || 'New'}
      - Previous Mistakes in this topic: ${relevantMistakes.length > 0 ? relevantMistakes.map(m => (m.questionId as any).questionText).join(', ') : 'None'}
      
      Instructions:
      1. Be encouraging and use a conversational tone.
      2. If the student has specific mistakes, focus on explaining those concepts clearly.
      3. Use a mix of English and Tamil (Tanglish) if appropriate to make it relatable for TN students.
      4. Keep answers concise but informative.
      5. If it's a new topic, give a brief overview first.
    `;

        const model = this.getModel(config);
        const chat = model.startChat({
            history: [
                { role: 'user', parts: [{ text: "Hello AI Tutor, help me revise." }] },
                { role: 'model', parts: [{ text: `Hello! I'm your TNPSC AI Tutor. I see we're working on ${topic.name}. ${topicStats?.status === 'Weak' ? "Don't worry about the previous difficulties, let's clear up those concepts together!" : "Let's dive in and strengthen your knowledge!"} What would you like to start with?` }] },
            ],
            generationConfig: {
                maxOutputTokens: 500,
            },
        });

        const result = await chat.sendMessage(userMessage);
        const response = await result.response;
        return response.text();
    }

    async generateCurrentAffairs(count: number = 3, config?: { apiKey?: string; modelName?: string }) {
        const today = new Date().toDateString();
        const prompt = `
            Generate ${count} short, factual "Current Affairs" or "Trending Topic" headlines relevant to Tamil Nadu / India / World for TNPSC exams.
            Assume today is: ${today}.
            
            Return ONLY a JSON array of objects with this structure:
            [
                {
                    "headline": "Short Headline",
                    "summary": "1-sentence summary"
                }
            ]
            
            Focus on Government Schemes, Science & Tech, Sports, or Awards suitable for competitive exams.
        `;

        try {
            const model = this.getModel(config);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            const parsed = parseModelJsonArray<{ headline: string; summary: string }>(text);
            return parsed || [];
        } catch (err) {
            console.error('Current Affairs generation failed', err);
            return [];
        }
    }

    async generateQuestions(topicName: string, notes: string, count: number = 5, config?: { apiKey?: string; modelName?: string }) {
        const prompt = `
            Act as a TNPSC Exam Controller. Based on the following study notes, generate ${count} high-quality multiple choice questions (MCQs).
            
            Topic: ${topicName}
            Notes: ${notes}
            
            Return ONLY a JSON array of objects with this structure:
            [
                {
                    "questionText": "Question here?",
                    "options": ["A", "B", "C", "D"],
                    "correctOption": 0,
                    "explanation": "Why this is correct",
                    "difficulty": "Medium"
                }
            ]
            
            Ensure questions follow TNPSC patterns (factual, statement-based, or matching).
        `;

        try {
            const model = this.getModel(config);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            const parsed = parseModelJsonArray<{
                questionText: string;
                options: string[];
                correctOption: number;
                explanation: string;
                difficulty: string;
            }>(text);
            if (!parsed) throw new Error('Failed to generate valid questions JSON');

            return parsed;
        } catch (err) {
            console.error('Question generation failed', err);
            return [];
        }
    }

    async generateQuestionsFromSubject(subject: string, count: number = 5, language: string = 'en', config?: { apiKey?: string; modelName?: string }) {
        const prompt = `
            Act as a TNPSC Exam Controller. Generate ${count} high-quality multiple choice questions (MCQs) for the subject "${subject}".
            Language: ${language === 'ta' ? 'Tamil' : language === 'mix' ? 'Tanglish (Tamil + English)' : 'English'}
            
            Return ONLY a JSON array of objects with this structure:
            [
                {
                    "questionText": "Question here?",
                    "options": ["A", "B", "C", "D"],
                    "correctOption": 0,
                    "explanation": "Why this is correct (in ${language})",
                    "difficulty": "Medium"
                }
            ]
            
            Ensure questions are relevant to TNPSC Group 1/2/4 syllabus.
        `;

        try {
            const model = this.getModel(config);
            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            const parsed = parseModelJsonArray<{
                questionText: string;
                options: string[];
                correctOption: number;
                explanation: string;
                difficulty: string;
            }>(text);
            return parsed || [];
        } catch (err) {
            console.error('Subject Question generation failed', err);
            return [];
        }
    }

    private async generateInterviewQuestion(examName: string, turns: InterviewTurnInput[], config?: { apiKey?: string; modelName?: string }) {
        const recentTurns = turns.slice(-3);
        const historyText = recentTurns.length
            ? recentTurns
                .map((turn, index) => `Q${index + 1}: ${turn.question}\nA${index + 1}: ${turn.answer}\nFeedback: ${turn.feedback}`)
                .join('\n\n')
            : 'No prior turns. Ask a warm opening question.';

        const prompt = `
            You are a professional TNPSC ${examName} interview panel member.
            Ask exactly ONE interview question at a time.
            The question should evaluate clarity, public-service mindset, and topic awareness.
            Keep the question short (max 30 words), formal, and realistic.

            Recent interview context:
            ${historyText}

            Return ONLY valid JSON:
            {
              "question": "Your next interview question"
            }
        `;

        const model = this.getModel(config);
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const parsed = parseModelJsonObject<{ question?: string }>(text);
        if (parsed?.question?.trim()) {
            return parsed.question.trim();
        }

        return 'Tell us about your motivation to serve in Tamil Nadu public administration.';
    }

    private async evaluateInterviewAnswer(examName: string, question: string, answer: string, config?: { apiKey?: string; modelName?: string }): Promise<InterviewEvaluation> {
        const prompt = `
            You are evaluating a TNPSC ${examName} interview candidate.

            Interview Question:
            ${question}

            Candidate Answer:
            ${answer}

            Evaluate the response and return ONLY valid JSON:
            {
              "confidenceScore": 0-100,
              "contentScore": 0-100,
              "communicationScore": 0-100,
              "overallScore": 0-100,
              "feedback": "3-5 sentences in simple Tanglish",
              "strengths": ["point 1", "point 2"],
              "improvements": ["point 1", "point 2"]
            }

            SCORING RULES:
            - confidenceScore: posture/conviction inferred from answer certainty and structure.
            - contentScore: factual relevance and depth.
            - communicationScore: clarity and concise expression.
            - overallScore should be balanced, not always average.
        `;

        const model = this.getModel(config);
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const parsed = parseModelJsonObject<Record<string, unknown>>(text);

        const lengthBasedFallback = Math.min(75, Math.max(35, Math.round(answer.trim().length / 4)));
        const confidenceScore = this.clampScore(parsed?.confidenceScore, lengthBasedFallback);
        const contentScore = this.clampScore(parsed?.contentScore, Math.max(30, lengthBasedFallback - 5));
        const communicationScore = this.clampScore(parsed?.communicationScore, Math.max(30, lengthBasedFallback - 2));
        const overallFallback = Math.round((confidenceScore + contentScore + communicationScore) / 3);
        const overallScore = this.clampScore(parsed?.overallScore, overallFallback);

        const feedback = typeof parsed?.feedback === 'string' && parsed.feedback.trim().length > 0
            ? parsed.feedback.trim()
            : 'Good attempt. Konjam structure improve pannunga: intro, key point, example, short conclusion.';

        const strengths = Array.isArray(parsed?.strengths)
            ? parsed.strengths.filter((item): item is string => typeof item === 'string').slice(0, 3)
            : [];

        const improvements = Array.isArray(parsed?.improvements)
            ? parsed.improvements.filter((item): item is string => typeof item === 'string').slice(0, 3)
            : [];

        return {
            confidenceScore,
            contentScore,
            communicationScore,
            overallScore,
            feedback,
            strengths,
            improvements,
        };
    }

    async startMockInterview(userId: string, examName: string, config?: { apiKey?: string; modelName?: string }) {
        const firstQuestion = await this.generateInterviewQuestion(examName, [], config);
        const session = await new this.interviewSessionModel({
            userId: new Types.ObjectId(userId),
            examName,
            status: 'ACTIVE',
            currentQuestion: firstQuestion,
            turns: [],
        }).save();

        return {
            sessionId: session._id,
            examName,
            question: firstQuestion,
        };
    }

    async submitMockInterviewAnswer(userId: string, sessionId: string, answer: string, config?: { apiKey?: string; modelName?: string }) {
        const trimmedAnswer = answer.trim();
        if (!trimmedAnswer) {
            throw new BadRequestException('answer is required');
        }

        const session = await this.interviewSessionModel.findOne({
            _id: new Types.ObjectId(sessionId),
            userId: new Types.ObjectId(userId),
        }).exec();

        if (!session) {
            throw new NotFoundException('Interview session not found');
        }
        if (session.status !== 'ACTIVE') {
            throw new BadRequestException('Interview session is already completed');
        }

        const evaluation = await this.evaluateInterviewAnswer(session.examName, session.currentQuestion, trimmedAnswer, config);
        const previousTurns = session.turns.map(turn => ({
            question: turn.question,
            answer: turn.answer,
            feedback: turn.feedback,
        }));
        const nextQuestion = await this.generateInterviewQuestion(session.examName, [
            ...previousTurns,
            {
                question: session.currentQuestion,
                answer: trimmedAnswer,
                feedback: evaluation.feedback,
            },
        ], config);

        session.turns.push({
            question: session.currentQuestion,
            answer: trimmedAnswer,
            confidenceScore: evaluation.confidenceScore,
            contentScore: evaluation.contentScore,
            communicationScore: evaluation.communicationScore,
            overallScore: evaluation.overallScore,
            feedback: evaluation.feedback,
            strengths: evaluation.strengths,
            improvements: evaluation.improvements,
        });
        session.currentQuestion = nextQuestion;
        await session.save();

        return {
            sessionId: session._id,
            feedback: evaluation.feedback,
            strengths: evaluation.strengths,
            improvements: evaluation.improvements,
            scores: {
                confidence: evaluation.confidenceScore,
                content: evaluation.contentScore,
                communication: evaluation.communicationScore,
                overall: evaluation.overallScore,
            },
            nextQuestion,
        };
    }

    async finishMockInterview(userId: string, sessionId: string) {
        const session = await this.interviewSessionModel.findOne({
            _id: new Types.ObjectId(sessionId),
            userId: new Types.ObjectId(userId),
        }).exec();

        if (!session) {
            throw new NotFoundException('Interview session not found');
        }

        session.status = 'COMPLETED';
        await session.save();

        const turns = session.turns.length;
        const averageOverallScore = turns > 0
            ? Math.round(session.turns.reduce((total, turn) => total + turn.overallScore, 0) / turns)
            : 0;

        return {
            sessionId: session._id,
            status: session.status,
            turns,
            averageOverallScore,
        };
    }
}
