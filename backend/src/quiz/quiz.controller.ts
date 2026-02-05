import { Controller, Post, Body, Get, Req, Headers, UseGuards, Param } from '@nestjs/common';
import { QuizService } from './quiz.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // Assuming path based on list_dir
import { Request } from 'express';

@Controller('quiz')
export class QuizController {
    constructor(private readonly quizService: QuizService) { }

    @Post('generate')
    @UseGuards(JwtAuthGuard)
    async generateQuiz(
        @Req() req: any,
        @Body() dto: { language: string; subject: string; count: number },
        @Headers('x-api-key') apiKey?: string,
        @Headers('x-ai-model') modelName?: string,
    ) {
        const userId = req.user.userId;
        const config = { apiKey, modelName };
        return this.quizService.generateCustomQuiz(userId, dto, config);
    }

    @Get('trending')
    async getTrendingNews(
        @Headers('x-api-key') apiKey?: string,
        @Headers('x-ai-model') modelName?: string,
    ) {
        const config = { apiKey, modelName };
        return this.quizService.getTrendingNews(config);
    }
    @Get(':id')
    async getQuiz(@Param('id') id: string) {
        return this.quizService.getQuizById(id);
    }
}
