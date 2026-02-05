import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { SyllabusModule } from '../syllabus/syllabus.module';
import { AnalyticsModule } from '../analytics/analytics.module';
import { UsersModule } from '../users/users.module';
import { InterviewSession, InterviewSessionSchema } from './schemas/interview-session.schema';
import { Eli5Response, Eli5ResponseSchema } from './schemas/eli5-response.schema';
import { CommonModule } from '../common/common.module';

@Module({
    imports: [
        ConfigModule,
        SyllabusModule,
        AnalyticsModule,
        UsersModule,
        CommonModule,
        MongooseModule.forFeature([
            { name: InterviewSession.name, schema: InterviewSessionSchema },
            { name: Eli5Response.name, schema: Eli5ResponseSchema },
        ]),
    ],
    providers: [AiService],
    controllers: [AiController],
    exports: [AiService],
})
export class AiModule { }
