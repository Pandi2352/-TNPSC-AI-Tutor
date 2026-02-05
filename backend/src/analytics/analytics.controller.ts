import { Controller, Get, UseGuards, Request, Post, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AnalyticsController {
    constructor(private analyticsService: AnalyticsService) { }

    @Get('mastery')
    @ApiOperation({ summary: 'Get topic-wise mastery scores for the user' })
    getMastery(@Request() req: any) {
        return this.analyticsService.getUserStats(req.user.userId);
    }

    @Get('mistakes')
    @ApiOperation({ summary: 'Get mistake notebook (wrong answers)' })
    getMistakes(@Request() req: any) {
        return this.analyticsService.getMistakeNotebook(req.user.userId);
    }

    @Get('blueprint')
    @ApiOperation({ summary: 'Get 5-axis syllabus blueprint (History, Geography, Tamil, Maths, Science)' })
    getBlueprint(@Request() req: any) {
        return this.analyticsService.getSyllabusBlueprint(req.user.userId);
    }

    @Post('sync/:topicId')
    @ApiOperation({ summary: 'Manually trigger mastery calculation for a topic' })
    syncMastery(@Request() req: any, @Param('topicId') topicId: string) {
        return this.analyticsService.calculateAndSaveMastery(req.user.userId, topicId);
    }
}
