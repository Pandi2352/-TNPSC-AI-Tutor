import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SyllabusService } from './syllabus.service';
import { SyllabusController } from './syllabus.controller';
import { Exam, ExamSchema } from './schemas/exam.schema';
import { Subject, SubjectSchema } from './schemas/subject.schema';
import { Topic, TopicSchema } from './schemas/topic.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Exam.name, schema: ExamSchema },
            { name: Subject.name, schema: SubjectSchema },
            { name: Topic.name, schema: TopicSchema },
        ]),
    ],
    providers: [SyllabusService],
    controllers: [SyllabusController],
    exports: [SyllabusService],
})
export class SyllabusModule { }
