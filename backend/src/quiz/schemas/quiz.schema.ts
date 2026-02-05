import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type QuizDocument = Quiz & Document;

@Schema({ timestamps: true })
class QuizQuestion {
    @Prop({ required: true })
    questionText: string;

    @Prop({ required: true, type: [String] })
    options: string[];

    @Prop({ required: true })
    correctOption: number;

    @Prop()
    explanation: string;

    @Prop()
    difficulty: string;
}

@Schema({ timestamps: true })
export class Quiz {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ required: true })
    title: string;

    @Prop({ required: true, enum: ['CUSTOM', 'NEWS', 'TOPIC', 'MOCK'] })
    type: string;

    @Prop({ type: Object })
    config: {
        language: string;
        subject?: string;
        topicId?: string;
        questionCount: number;
    };

    @Prop({ type: [SchemaFactory.createForClass(QuizQuestion)] })
    questions: QuizQuestion[];

    @Prop({ default: false })
    isCompleted: boolean;

    @Prop()
    score: number;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);
