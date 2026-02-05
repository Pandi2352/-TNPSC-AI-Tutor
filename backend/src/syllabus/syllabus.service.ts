import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam, ExamDocument } from './schemas/exam.schema';
import { Subject, SubjectDocument } from './schemas/subject.schema';
import { Topic, TopicDocument } from './schemas/topic.schema';

@Injectable()
export class SyllabusService {
    constructor(
        @InjectModel(Exam.name) public examModel: Model<ExamDocument>,
        @InjectModel(Subject.name) public subjectModel: Model<SubjectDocument>,
        @InjectModel(Topic.name) public topicModel: Model<TopicDocument>,
    ) { }

    async getExams(): Promise<Exam[]> {
        return this.examModel.find({ isActive: true }).exec();
    }

    async getSubjects(examId: string): Promise<Subject[]> {
        return this.subjectModel.find({ examId: new Types.ObjectId(examId) }).sort({ order: 1 }).exec();
    }

    async getTopics(subjectId: string): Promise<Topic[]> {
        return this.topicModel.find({ subjectId: new Types.ObjectId(subjectId) }).sort({ order: 1 }).exec();
    }

    async getTopicById(id: string): Promise<TopicDocument | null> {
        return this.topicModel.findById(id).exec();
    }

    async saveSyllabusSkeleton(examId: string, skeletonData: any) {
        const exam = await this.examModel.findById(examId);
        if (!exam) return;

        await this.examModel.findByIdAndUpdate(examId, { status: 'Creating syllabus structure...' });

        for (const sData of skeletonData.subjects) {
            const subject = await this.createSubject({
                examId: new Types.ObjectId(examId),
                name: sData.name,
                order: skeletonData.subjects.indexOf(sData) + 1,
            });

            for (const tData of sData.topics) {
                await this.createTopic({
                    subjectId: subject._id as Types.ObjectId,
                    name: tData.name,
                    order: sData.topics.indexOf(tData) + 1,
                    status: 'pending',
                    notes: { en: '', ta: '', mix: '' } // Empty initially
                });
            }
        }

        await this.examModel.findByIdAndUpdate(examId, { status: 'Structure Ready. Generating detailed notes...' });
    }

    async updateTopicNotes(topicId: string, notes: any) {
        await this.topicModel.findByIdAndUpdate(topicId, {
            notes,
            status: 'completed'
        });
    }

    async getAllTopicsForExam(examId: string) {
        // Aggregate to find all topics linked to subjects of this exam
        const subjects = await this.subjectModel.find({ examId: new Types.ObjectId(examId) }).select('_id').exec();
        const subjectIds = subjects.map(s => s._id);
        return this.topicModel.find({ subjectId: { $in: subjectIds } }).exec();
    }

    // Seed helpers
    async createExam(data: Partial<Exam>): Promise<ExamDocument> {
        return new this.examModel(data).save();
    }

    async createSubject(data: Partial<Subject>): Promise<SubjectDocument> {
        return new this.subjectModel(data).save();
    }

    async createTopic(data: Partial<Topic>): Promise<TopicDocument> {
        return new this.topicModel(data).save();
    }
}
