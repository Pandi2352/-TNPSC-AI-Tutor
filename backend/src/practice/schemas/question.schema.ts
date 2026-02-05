import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QuestionDocument = Question & Document;

@Schema({ timestamps: true })
export class Question {
    @Prop({ type: Types.ObjectId, ref: 'Topic', required: true })
    topicId: Types.ObjectId;

    @Prop({ required: true })
    questionText: string;

    @Prop({ type: [String], required: true })
    options: string[];

    @Prop({ required: true })
    correctOption: number; // Index of the correct option

    @Prop()
    explanation: string;

    @Prop({ enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' })
    difficulty: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
