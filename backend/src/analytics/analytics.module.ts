import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { UserTopicStats, UserTopicStatsSchema } from './schemas/user-topic-stats.schema';
import { Attempt, AttemptSchema } from '../practice/schemas/attempt.schema';
import { UserEvent, UserEventSchema } from '../events/schemas/event.schema';
import { Question, QuestionSchema } from '../practice/schemas/question.schema';
import { Topic, TopicSchema } from '../syllabus/schemas/topic.schema';
import { Subject, SubjectSchema } from '../syllabus/schemas/subject.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: UserTopicStats.name, schema: UserTopicStatsSchema },
            { name: Attempt.name, schema: AttemptSchema },
            { name: UserEvent.name, schema: UserEventSchema },
            { name: Question.name, schema: QuestionSchema },
            { name: Topic.name, schema: TopicSchema },
            { name: Subject.name, schema: SubjectSchema },
        ]),
    ],
    providers: [AnalyticsService],
    controllers: [AnalyticsController],
    exports: [AnalyticsService],
})
export class AnalyticsModule { }
