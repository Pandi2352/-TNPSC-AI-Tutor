import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserTopicStats, UserTopicStatsDocument } from './schemas/user-topic-stats.schema';
import { Attempt, AttemptDocument } from '../practice/schemas/attempt.schema';
import { UserEvent, UserEventDocument } from '../events/schemas/event.schema';
import { Question, QuestionDocument } from '../practice/schemas/question.schema';
import { Topic, TopicDocument } from '../syllabus/schemas/topic.schema';
import { Subject, SubjectDocument } from '../syllabus/schemas/subject.schema';

const BLUEPRINT_AXES = ['History', 'Geography', 'Tamil', 'Maths', 'Science'] as const;
type BlueprintAxis = typeof BLUEPRINT_AXES[number];

@Injectable()
export class AnalyticsService {
    constructor(
        @InjectModel(UserTopicStats.name) private statsModel: Model<UserTopicStatsDocument>,
        @InjectModel(Attempt.name) private attemptModel: Model<AttemptDocument>,
        @InjectModel(UserEvent.name) private eventModel: Model<UserEventDocument>,
        @InjectModel(Question.name) private questionModel: Model<QuestionDocument>,
        @InjectModel(Topic.name) private topicModel: Model<TopicDocument>,
        @InjectModel(Subject.name) private subjectModel: Model<SubjectDocument>,
    ) { }

    async calculateAndSaveMastery(userId: string, topicId: string) {
        const userObjId = new Types.ObjectId(userId);
        const topicObjId = new Types.ObjectId(topicId);

        // 1. Get all attempts for this topic
        const attempts = await this.attemptModel.find({ userId: userObjId, questionId: { $in: await this.getQuestionIdsForTopic(topicId) } }).exec();

        // 2. Get reading events
        const events = await this.eventModel.find({ userId: userObjId, topicId: topicObjId }).exec();
        const isRead = events.some(e => e.eventType === 'SCROLL_75');

        const totalAttempts = attempts.length;
        const correctAttempts = attempts.filter(a => a.isCorrect).length;
        const avgTime = totalAttempts > 0 ? attempts.reduce((acc, curr) => acc + curr.timeSpentSeconds, 0) / totalAttempts : 0;

        // 3. Mastery Score Formula (Example)
        // 50% Accuracy + 30% Reading + 20% Speed (inverse of time)
        let accuracyScore = totalAttempts > 0 ? (correctAttempts / totalAttempts) * 50 : 0;
        let readingScore = isRead ? 30 : 0;
        let speedScore = totalAttempts > 0 ? Math.max(0, 20 - (avgTime / 5)) : 0; // Penalty for slow answers

        const masteryScore = Math.min(100, Math.round(accuracyScore + readingScore + speedScore));

        let status = 'Weak';
        if (masteryScore > 70) status = 'Strong';
        else if (masteryScore > 40) status = 'Medium';

        // 4. Update or Create Stats
        return this.statsModel.findOneAndUpdate(
            { userId: userObjId, topicId: topicObjId },
            {
                masteryScore,
                totalAttempts,
                correctAttempts,
                avgTimeSpentSeconds: avgTime,
                isRead,
                status,
                lastAttemptAt: new Date(),
                // Simple Spaced Repetition: If weak, revise in 1 day; if strong, in 7 days
                nextRevisionAt: status === 'Weak' ? new Date(Date.now() + 86400000) : new Date(Date.now() + 604800000),
            },
            { upsert: true, new: true }
        );
    }

    private async getQuestionIdsForTopic(topicId: string): Promise<Types.ObjectId[]> {
        const questions = await this.questionModel.find({ topicId: new Types.ObjectId(topicId) }, { _id: 1 }).exec();
        return questions.map(q => q._id as Types.ObjectId);
    }

    async getMistakeNotebook(userId: string) {
        return this.attemptModel.find({ userId: new Types.ObjectId(userId), isCorrect: false })
            .populate('questionId')
            .sort({ createdAt: -1 })
            .exec();
    }

    async getUserStats(userId: string) {
        return this.statsModel.find({ userId: new Types.ObjectId(userId) }).exec();
    }

    private classifyBlueprintAxis(subjectName: string, topicName: string): BlueprintAxis {
        const combined = `${subjectName} ${topicName}`.toLowerCase();

        const keywordMap: Record<BlueprintAxis, string[]> = {
            History: [
                'history',
                'ancient',
                'medieval',
                'modern',
                'freedom',
                'national movement',
                'culture',
                'heritage',
                'polity',
                'constitution',
                'governance',
                'economy',
                'indian national',
            ],
            Geography: [
                'geography',
                'earth',
                'climate',
                'soil',
                'river',
                'monsoon',
                'map',
                'resource',
                'agriculture',
                'environment',
                'ecology',
                'disaster',
            ],
            Tamil: [
                'tamil',
                'language',
                'grammar',
                'ilakkanam',
                'literature',
                'poem',
                'prose',
                'comprehension',
                'translation',
            ],
            Maths: [
                'math',
                'mathematics',
                'aptitude',
                'quantitative',
                'algebra',
                'arithmetic',
                'ratio',
                'percentage',
                'number',
                'data interpretation',
                'geometry',
                'reasoning',
            ],
            Science: [
                'science',
                'physics',
                'chemistry',
                'biology',
                'botany',
                'zoology',
                'computer',
                'technology',
                'space',
                'health',
                'general science',
                'current affairs',
            ],
        };

        let bestAxis: BlueprintAxis = 'Science';
        let bestScore = 0;

        for (const axis of BLUEPRINT_AXES) {
            const score = keywordMap[axis].reduce((total, keyword) => {
                return total + (combined.includes(keyword) ? 1 : 0);
            }, 0);

            if (score > bestScore) {
                bestScore = score;
                bestAxis = axis;
            }
        }

        return bestAxis;
    }

    async getSyllabusBlueprint(userId: string) {
        const stats = await this.statsModel.find({ userId: new Types.ObjectId(userId) }).lean().exec();

        const emptyAxisData = BLUEPRINT_AXES.map(axis => ({
            axis,
            score: 0,
            topics: 0,
        }));

        if (stats.length === 0) {
            return {
                axes: emptyAxisData,
                overallScore: 0,
                totalTopics: 0,
                classifiedTopics: 0,
            };
        }

        const topicIds = stats.map(stat => stat.topicId as Types.ObjectId);
        const topics = await this.topicModel.find({ _id: { $in: topicIds } }).select('_id subjectId name').lean().exec();
        const topicById = new Map<string, { subjectId: Types.ObjectId; name: string }>();

        for (const topic of topics) {
            topicById.set(topic._id.toString(), {
                subjectId: topic.subjectId as Types.ObjectId,
                name: topic.name,
            });
        }

        const subjectIds = topics.map(topic => topic.subjectId as Types.ObjectId);
        const subjects = await this.subjectModel.find({ _id: { $in: subjectIds } }).select('_id name').lean().exec();
        const subjectById = new Map<string, string>();

        for (const subject of subjects) {
            subjectById.set(subject._id.toString(), subject.name);
        }

        const buckets: Record<BlueprintAxis, number[]> = {
            History: [],
            Geography: [],
            Tamil: [],
            Maths: [],
            Science: [],
        };

        let classifiedTopics = 0;

        for (const stat of stats) {
            const topic = topicById.get(stat.topicId.toString());
            if (!topic) continue;

            const subjectName = subjectById.get(topic.subjectId.toString()) || '';
            const axis = this.classifyBlueprintAxis(subjectName, topic.name);

            buckets[axis].push(stat.masteryScore);
            classifiedTopics += 1;
        }

        const axes = BLUEPRINT_AXES.map(axis => {
            const values = buckets[axis];
            const score = values.length > 0
                ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
                : 0;

            return {
                axis,
                score,
                topics: values.length,
            };
        });

        const allScores = axes.flatMap(axis => buckets[axis.axis as BlueprintAxis]);
        const overallScore = allScores.length > 0
            ? Math.round(allScores.reduce((sum, value) => sum + value, 0) / allScores.length)
            : 0;

        return {
            axes,
            overallScore,
            totalTopics: stats.length,
            classifiedTopics,
        };
    }
}
