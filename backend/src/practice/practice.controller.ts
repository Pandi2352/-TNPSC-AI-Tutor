import { Controller, Post, Body, UseGuards, Request, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PracticeService } from './practice.service';
import { ReplayMistakeAttemptDto, StartSessionDto, SubmitAttemptDto } from './dto/practice.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('practice')
@Controller('practice')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PracticeController {
    constructor(private practiceService: PracticeService) { }

    @Post('session')
    @ApiOperation({ summary: 'Start a new practice session for a topic' })
    startSession(@Request() req: any, @Body() dto: StartSessionDto) {
        return this.practiceService.startSession(req.user.userId, dto);
    }

    @Post('attempt')
    @ApiOperation({ summary: 'Submit an answer for a question' })
    submitAttempt(@Request() req: any, @Body() dto: SubmitAttemptDto) {
        return this.practiceService.submitAttempt(req.user.userId, dto);
    }

    @Post('session/:id/finish')
    @ApiOperation({ summary: 'Finish a practice session' })
    finishSession(@Param('id') id: string) {
        return this.practiceService.finishSession(id);
    }

    @Post('session/more-questions')
    @ApiOperation({ summary: 'Poll/Get more questions for the session' })
    getMoreQuestions(@Body() dto: { topicId: string, currentQuestionIds: string[] }) {
        return this.practiceService.getMoreQuestions(dto.topicId, dto.currentQuestionIds);
    }

    @Post('mistake-replay/attempt')
    @ApiOperation({ summary: 'Replay a mistake question and store a fresh attempt' })
    submitMistakeReplayAttempt(@Request() req: any, @Body() dto: ReplayMistakeAttemptDto) {
        return this.practiceService.submitMistakeReplayAttempt(req.user.userId, dto);
    }
}
