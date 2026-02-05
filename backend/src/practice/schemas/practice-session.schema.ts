import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PracticeSessionDocument = PracticeSession & Document;

@Schema({ timestamps: true })
export class PracticeSession {
    @Prop({ default: 'PRACTICE', enum: ['PRACTICE', 'MISTAKE_REPLAY'] })
    mode: string;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Topic', required: true })
    topicId: Types.ObjectId;

    @Prop({ default: 'IN_PROGRESS', enum: ['IN_PROGRESS', 'COMPLETED'] })
    status: string;

    @Prop({ default: 0 })
    score: number;

    @Prop({ default: 0 })
    totalQuestions: number;

    @Prop({ default: 0 })
    completedQuestions: number;

    @Prop()
    startTime: Date;

    @Prop()
    endTime: Date;
}

export const PracticeSessionSchema = SchemaFactory.createForClass(PracticeSession);
