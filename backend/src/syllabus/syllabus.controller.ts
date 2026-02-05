import { Controller, Get, Query, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SyllabusService } from './syllabus.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('syllabus')
@Controller('syllabus')
export class SyllabusController {
    constructor(private syllabusService: SyllabusService) { }

    @Get('exams')
    @ApiOperation({ summary: 'Get all active exams' })
    getExams() {
        return this.syllabusService.getExams();
    }

    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @Get('topics/:id')
    @ApiOperation({ summary: 'Get topic details by ID' })
    getTopicById(@Param('id') id: string) {
        return this.syllabusService.getTopicById(id);
    }

    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @Get('subjects')
    @ApiOperation({ summary: 'Get subjects for an exam' })
    getSubjects(@Query('examId') examId: string) {
        return this.syllabusService.getSubjects(examId);
    }

    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @Get('topics')
    @ApiOperation({ summary: 'Get topics for a subject' })
    getTopics(@Query('subjectId') subjectId: string) {
        return this.syllabusService.getTopics(subjectId);
    }
}
