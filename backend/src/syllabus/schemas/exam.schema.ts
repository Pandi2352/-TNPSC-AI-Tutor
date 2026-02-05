import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ExamDocument = Exam & Document;

@Schema({ timestamps: true })
export class Exam {
    @Prop({ required: true })
    name: string;

    @Prop()
    description: string;

    @Prop({ default: true })
    isActive: boolean;

    @Prop({ default: false })
    isGenerating: boolean;

    @Prop({ default: 'Ready' })
    status: string;
}

export const ExamSchema = SchemaFactory.createForClass(Exam);
