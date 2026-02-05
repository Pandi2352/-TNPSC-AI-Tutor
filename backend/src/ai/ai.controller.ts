import { Controller, Post, Body, UseGuards, Request, Get, Param, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SyllabusService } from '../syllabus/syllabus.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Eli5Dto, StartInterviewDto, SubmitInterviewAnswerDto } from './dto/ai.dto';
import { RateLimit } from '../common/decorators/rate-limit.decorator';
import { RateLimitGuard } from '../common/guards/rate-limit.guard';

@ApiTags('ai')
@Controller('ai')
@UseGuards(JwtAuthGuard, RateLimitGuard)
@ApiBearerAuth()
@RateLimit(30, 60)
export class AiController {
    constructor(
        private aiService: AiService,
        private syllabusService: SyllabusService,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
    ) { }

    @Post('onboard')
    @ApiOperation({ summary: 'Initialize onboarding: Select exam and language' })
    async onboard(@Request() req: any, @Body() dto: { examName: string, language: string }) {
        let exam: any = await this.syllabusService.examModel.findOne({ name: dto.examName }).exec();

        // Update user preferences immediately
        await this.userModel.findByIdAndUpdate(req.user.userId, {
            targetExamName: dto.examName,
            preferredLanguage: dto.language,
        });

        if (!exam) {
            // Create placeholders
            exam = await this.syllabusService.createExam({
                name: dto.examName,
                isGenerating: true,
                status: 'Starting AI Guru...'
            });

            // Trigger background generation
            this.generateFullSyllabusBackground(exam._id.toString(), dto.examName);
        }

        return {
            success: true,
            examId: exam._id,
            status: exam.status,
            isGenerating: exam.isGenerating
        };
    }

    @Get('onboard/status/:examId')
    @ApiOperation({ summary: 'Get syllabus generation status' })
    async getStatus(@Param('examId') examId: string) {
        const exam = await this.syllabusService.examModel.findById(examId).exec();
        if (!exam) return { status: 'NotFound' };
        return {
            status: exam.status,
            isGenerating: exam.isGenerating,
            examId: exam._id
        };
    }

    @Patch('onboard/complete')
    @ApiOperation({ summary: 'Finalize onboarding process' })
    async completeOnboarding(@Request() req: any) {
        await this.userModel.findByIdAndUpdate(req.user.userId, {
            setupCompleted: true,
        });
        return { success: true };
    }

    private async generateFullSyllabusBackground(examId: string, examName: string) {
        try {
            // Phase 1: Structure
            const syllabusSkeleton = await this.aiService.generateSyllabusSkeleton(examName);
            await this.syllabusService.saveSyllabusSkeleton(examId, syllabusSkeleton);

            // Phase 2: Content (Async per topic)
            this.generateAllNotesBackground(examId, examName);

        } catch (err) {
            console.error('Background syllabus generation failed', err);
            await this.syllabusService.examModel.findByIdAndUpdate(examId, {
                status: 'Error: Generation Failed',
                isGenerating: false
            });
        }
    }

    private async generateAllNotesBackground(examId: string, examName: string) {
        try {
            const topics = await this.syllabusService.getAllTopicsForExam(examId);

            // Mark generation as active but ready for user navigation
            await this.syllabusService.examModel.findByIdAndUpdate(examId, {
                status: 'Ready',
                isGenerating: false,
                description: `AI Generated Syllabus for ${examName}. Notes are generating in background...`
            });

            for (const topic of topics) {
                // Skip if already has notes (partial resume)
                if (topic.status === 'completed') continue;

                // Update status for transparency (optional, maybe too much DB write)
                // await this.syllabusService.topicModel.findByIdAndUpdate(topic._id, { status: 'generating' });

                console.log(`Generating notes for topic: ${topic.name}`);
                const notes = await this.aiService.generateTopicNotes(topic.name, examName);

                if (notes) {
                    await this.syllabusService.updateTopicNotes(topic._id.toString(), notes);
                }
            }
        } catch (err) {
            console.error('Background notes generation failed', err);
        }
    }

    @Post('chat')
    @ApiOperation({ summary: 'Chat with AI Tutor for topic revision' })
    @RateLimit(20, 60)
    async chat(@Request() req: any, @Body() dto: { topicId: string, message: string }) {
        const text = await this.aiService.getRevisionResponse(req.user.userId, dto.topicId, dto.message);
        return { response: text };
    }

    @Post('eli5')
    @ApiOperation({ summary: 'Rewrite a note section in simple Tanglish with analogy' })
    @RateLimit(12, 60)
    async explainLikeIm5(@Request() req: any, @Body() dto: Eli5Dto) {
        let topicName = dto.topicName?.trim();

        if (!topicName && dto.topicId) {
            const topic = await this.syllabusService.getTopicById(dto.topicId);
            topicName = topic?.name;
        }

        const rewritten = await this.aiService.explainLikeIm5(
            req.user.userId,
            topicName || 'TNPSC Topic',
            dto.sectionText,
            dto.topicId,
            dto.language,
            dto.analogyPreference,
        );

        return rewritten;
    }

    @Post('interview/start')
    @ApiOperation({ summary: 'Start a mock TNPSC interview session' })
    @RateLimit(10, 60)
    async startMockInterview(@Request() req: any, @Body() dto: StartInterviewDto) {
        const user = await this.userModel.findById(req.user.userId).exec();
        const examName = dto.examName || user?.targetExamName || 'TNPSC Group 2';

        return this.aiService.startMockInterview(req.user.userId, examName);
    }

    @Post('interview/respond')
    @ApiOperation({ summary: 'Submit candidate answer and get interview feedback + next question' })
    @RateLimit(20, 60)
    async respondMockInterview(@Request() req: any, @Body() dto: SubmitInterviewAnswerDto) {
        return this.aiService.submitMockInterviewAnswer(req.user.userId, dto.sessionId, dto.answer);
    }

    @Post('interview/:sessionId/finish')
    @ApiOperation({ summary: 'Finish an active mock interview session' })
    async finishMockInterview(@Request() req: any, @Param('sessionId') sessionId: string) {
        return this.aiService.finishMockInterview(req.user.userId, sessionId);
    }
}
