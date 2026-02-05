import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Quiz, QuizDocument } from './schemas/quiz.schema';
import { AiService } from '../ai/ai.service';

@Injectable()
export class QuizService {
    constructor(
        @InjectModel(Quiz.name) private quizModel: Model<QuizDocument>,
        private aiService: AiService,
    ) { }

    async generateCustomQuiz(
        userId: string,
        dto: { language: string; subject: string; count: number },
        config?: { apiKey?: string; modelName?: string }
    ) {
        const questions = await this.aiService.generateQuestionsFromSubject(
            dto.subject,
            dto.count,
            dto.language,
            config
        );

        const quiz = new this.quizModel({
            userId: new Types.ObjectId(userId),
            title: `Custom Quiz: ${dto.subject}`,
            type: 'CUSTOM',
            config: {
                language: dto.language,
                subject: dto.subject,
                questionCount: dto.count,
            },
            questions,
        });

        return await quiz.save();
    }

    async getQuizById(quizId: string) {
        return this.quizModel.findById(quizId).exec();
    }

    async getTrendingNews(config?: { apiKey?: string; modelName?: string }) {
        return this.aiService.generateCurrentAffairs(3, config);
    }
}
