import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Question, QuestionDocument } from './schemas/question.schema';
import { PracticeSession, PracticeSessionDocument } from './schemas/practice-session.schema';
import { Attempt, AttemptDocument } from './schemas/attempt.schema';
import { ReplayMistakeAttemptDto, StartSessionDto, SubmitAttemptDto } from './dto/practice.dto';
import { AnalyticsService } from '../analytics/analytics.service';
import { AiService } from '../ai/ai.service';
import { SyllabusService } from '../syllabus/syllabus.service';

@Injectable()
export class PracticeService {
    constructor(
        @InjectModel(Question.name) public questionModel: Model<QuestionDocument>,
        @InjectModel(PracticeSession.name) public sessionModel: Model<PracticeSessionDocument>,
        @InjectModel(Attempt.name) public attemptModel: Model<AttemptDocument>,
        private analyticsService: AnalyticsService,
        private aiService: AiService,
        private syllabusService: SyllabusService,
    ) { }

    async startSession(userId: string, dto: StartSessionDto) {
        const count = dto.count || 10;
        let questions = await this.questionModel.find({ topicId: new Types.ObjectId(dto.topicId) }).limit(count).exec();

        const session = new this.sessionModel({
            mode: 'PRACTICE',
            userId: new Types.ObjectId(userId),
            topicId: new Types.ObjectId(dto.topicId),
            totalQuestions: count,
            startTime: new Date(),
            status: 'IN_PROGRESS'
        });

        const savedSession = await session.save();

        // If we don't have enough questions, start background generation
        if (questions.length < count) {
            this.generateQuestionsInBackground(dto.topicId, count);
        }

        return {
            sessionId: savedSession._id,
            questions: questions.map(q => ({
                _id: q._id,
                questionText: q.questionText,
                options: q.options,
                difficulty: q.difficulty,
            })),
            totalAvailable: questions.length
        };
    }

    private async generateQuestionsInBackground(topicId: string, totalNeeded: number) {
        try {
            const topic = await this.syllabusService.getTopicById(topicId);
            if (!topic) return;

            let currentCount = await this.questionModel.countDocuments({ topicId: new Types.ObjectId(topicId) }).exec();

            while (currentCount < totalNeeded) {
                // Generate smaller batches (2) for faster "time-to-first-byte" feel for the user
                const batchSize = Math.min(2, totalNeeded - currentCount);
                console.log(`Generating batch of ${batchSize} questions for ${topic.name}...`);

                const aiQuestions = await this.aiService.generateQuestions(topic.name, topic.notes.en, batchSize);

                for (const qData of aiQuestions) {
                    await this.createQuestion({
                        topicId: new Types.ObjectId(topicId),
                        ...qData
                    });
                }

                currentCount += aiQuestions.length;
                if (aiQuestions.length === 0) break; // Avoid infinite loop on AI failure
            }
        } catch (err) {
            console.error('Background question generation failed', err);
        }
    }

    async getMoreQuestions(topicId: string, currentQuestionIds: string[], limit: number = 5) {
        const questions = await this.questionModel.find({
            topicId: new Types.ObjectId(topicId),
            _id: { $nin: currentQuestionIds.map(id => new Types.ObjectId(id)) }
        }).limit(limit).exec();

        return questions.map(q => ({
            _id: q._id,
            questionText: q.questionText,
            options: q.options,
            difficulty: q.difficulty,
        }));
    }

    async submitAttempt(userId: string, dto: SubmitAttemptDto) {
        const question = await this.questionModel.findById(dto.questionId);
        if (!question) throw new NotFoundException('Question not found');

        const isCorrect = question.correctOption === dto.selectedOption;

        const attempt = new this.attemptModel({
            userId: new Types.ObjectId(userId),
            sessionId: new Types.ObjectId(dto.sessionId),
            questionId: new Types.ObjectId(dto.questionId),
            selectedOption: dto.selectedOption,
            isCorrect,
            timeSpentSeconds: dto.timeSpentSeconds,
        });

        await attempt.save();

        // Update session progress
        await this.sessionModel.findByIdAndUpdate(dto.sessionId, {
            $inc: {
                completedQuestions: 1,
                score: isCorrect ? 1 : 0
            }
        });

        return {
            isCorrect,
            correctOption: question.correctOption,
            explanation: question.explanation,
        };
    }

    async submitMistakeReplayAttempt(userId: string, dto: ReplayMistakeAttemptDto) {
        const question = await this.questionModel.findById(dto.questionId).exec();
        if (!question) throw new NotFoundException('Question not found');

        const userObjectId = new Types.ObjectId(userId);
        const topicObjectId = question.topicId as Types.ObjectId;
        const isCorrect = question.correctOption === dto.selectedOption;

        let session = await this.sessionModel.findOne({
            mode: 'MISTAKE_REPLAY',
            userId: userObjectId,
            topicId: topicObjectId,
            status: 'IN_PROGRESS',
        }).sort({ createdAt: -1 }).exec();

        if (!session) {
            session = await new this.sessionModel({
                mode: 'MISTAKE_REPLAY',
                userId: userObjectId,
                topicId: topicObjectId,
                totalQuestions: 0,
                completedQuestions: 0,
                score: 0,
                startTime: new Date(),
                status: 'IN_PROGRESS',
            }).save();
        }

        const attempt = await new this.attemptModel({
            userId: userObjectId,
            sessionId: session._id as Types.ObjectId,
            questionId: question._id as Types.ObjectId,
            selectedOption: dto.selectedOption,
            isCorrect,
            timeSpentSeconds: dto.timeSpentSeconds ?? 15,
        }).save();

        await this.sessionModel.findByIdAndUpdate(session._id, {
            $inc: {
                totalQuestions: 1,
                completedQuestions: 1,
                score: isCorrect ? 1 : 0,
            },
        }).exec();

        await this.analyticsService.calculateAndSaveMastery(userId, question.topicId.toString());

        return {
            replayAttemptId: attempt._id,
            isCorrect,
            correctOption: question.correctOption,
            explanation: question.explanation,
            topicId: question.topicId,
            questionId: question._id,
        };
    }

    async finishSession(sessionId: string) {
        const session = await this.sessionModel.findByIdAndUpdate(sessionId, {
            status: 'COMPLETED',
            endTime: new Date(),
        }, { new: true });

        if (session) {
            await this.analyticsService.calculateAndSaveMastery(session.userId.toString(), session.topicId.toString());
        }

        return session;
    }

    // Seed Helper
    async createQuestion(data: Partial<Question>) {
        return new this.questionModel(data).save();
    }
}
