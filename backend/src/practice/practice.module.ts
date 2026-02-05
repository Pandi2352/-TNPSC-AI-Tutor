import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PracticeService } from './practice.service';
import { PracticeController } from './practice.controller';
import { Question, QuestionSchema } from './schemas/question.schema';
import { PracticeSession, PracticeSessionSchema } from './schemas/practice-session.schema';
import { Attempt, AttemptSchema } from './schemas/attempt.schema';
import { AnalyticsModule } from '../analytics/analytics.module';
import { AiModule } from '../ai/ai.module';
import { SyllabusModule } from '../syllabus/syllabus.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Question.name, schema: QuestionSchema },
            { name: PracticeSession.name, schema: PracticeSessionSchema },
            { name: Attempt.name, schema: AttemptSchema },
        ]),
        AnalyticsModule,
        AiModule,
        SyllabusModule,
    ],
    providers: [PracticeService],
    controllers: [PracticeController],
    exports: [PracticeService],
})
export class PracticeModule { }
