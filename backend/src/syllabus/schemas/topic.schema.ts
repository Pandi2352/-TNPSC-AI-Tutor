import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TopicDocument = Topic & Document;

@Schema({ timestamps: true })
export class Topic {
    @Prop({ type: Types.ObjectId, ref: 'Subject', required: true })
    subjectId: Types.ObjectId;

    @Prop({ required: true })
    name: string;

    @Prop({
        type: {
            en: { type: String, default: '' },
            ta: { type: String, default: '' },
            mix: { type: String, default: '' },
        },
        default: { en: '', ta: '', mix: '' },
    })
    notes: {
        en: string;
        ta: string;
        mix: string;
    };

    @Prop({ default: 0 })
    order: number;

    @Prop({ default: 'pending' }) // pending, generating, completed, error
    status: string;
}

export const TopicSchema = SchemaFactory.createForClass(Topic);
