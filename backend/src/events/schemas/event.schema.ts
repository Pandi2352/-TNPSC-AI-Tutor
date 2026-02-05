import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserEventDocument = UserEvent & Document;

@Schema({ timestamps: true })
export class UserEvent {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Topic', required: true })
    topicId: Types.ObjectId;

    @Prop({ required: true, enum: ['VIEW', 'SCROLL_75', 'BOOKMARK', 'SWITCH_LANGUAGE', 'DOUBT'] })
    eventType: string;

    @Prop({ type: Object })
    metadata: any;
}

export const UserEventSchema = SchemaFactory.createForClass(UserEvent);
