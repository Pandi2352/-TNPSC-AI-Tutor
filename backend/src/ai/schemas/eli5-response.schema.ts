import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type Eli5ResponseDocument = Eli5Response & Document;

@Schema({ timestamps: true })
export class Eli5Response {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Topic' })
    topicId?: Types.ObjectId;

    @Prop({ required: true })
    topicName: string;

    @Prop({ required: true, enum: ['en', 'ta', 'mix'], default: 'en' })
    language: string;

    @Prop({ required: true })
    sectionHash: string;

    @Prop({ required: true })
    sectionText: string;

    @Prop({ required: true })
    eli5: string;

    @Prop({ required: true })
    analogyUsed: string;

    @Prop()
    requestedAnalogy?: string;
}

export const Eli5ResponseSchema = SchemaFactory.createForClass(Eli5Response);

Eli5ResponseSchema.index({ userId: 1, topicId: 1, language: 1, sectionHash: 1, updatedAt: -1 });
