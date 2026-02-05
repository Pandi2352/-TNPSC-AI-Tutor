import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InterviewSessionDocument = InterviewSession & Document;

@Schema({ _id: false })
export class InterviewTurn {
    @Prop({ required: true })
    question: string;

    @Prop({ required: true })
    answer: string;

    @Prop({ required: true, min: 0, max: 100 })
    confidenceScore: number;

    @Prop({ required: true, min: 0, max: 100 })
    contentScore: number;

    @Prop({ required: true, min: 0, max: 100 })
    communicationScore: number;

    @Prop({ required: true, min: 0, max: 100 })
    overallScore: number;

    @Prop({ required: true })
    feedback: string;

    @Prop({ type: [String], default: [] })
    strengths: string[];

    @Prop({ type: [String], default: [] })
    improvements: string[];
}

const InterviewTurnSchema = SchemaFactory.createForClass(InterviewTurn);

@Schema({ timestamps: true })
export class InterviewSession {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ required: true })
    examName: string;

    @Prop({ required: true, enum: ['ACTIVE', 'COMPLETED'], default: 'ACTIVE' })
    status: string;

    @Prop({ required: true })
    currentQuestion: string;

    @Prop({ type: [InterviewTurnSchema], default: [] })
    turns: InterviewTurn[];
}

export const InterviewSessionSchema = SchemaFactory.createForClass(InterviewSession);

InterviewSessionSchema.index({ userId: 1, status: 1, updatedAt: -1 });
