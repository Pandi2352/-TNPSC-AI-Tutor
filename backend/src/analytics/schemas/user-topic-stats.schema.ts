import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserTopicStatsDocument = UserTopicStats & Document;

@Schema({ timestamps: true })
export class UserTopicStats {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    userId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Topic', required: true })
    topicId: Types.ObjectId;

    @Prop({ default: 0 })
    masteryScore: number; // 0 to 100

    @Prop({ default: 0 })
    totalAttempts: number;

    @Prop({ default: 0 })
    correctAttempts: number;

    @Prop({ default: 0 })
    avgTimeSpentSeconds: number;

    @Prop({ default: false })
    isRead: boolean; // Based on 75% scroll event

    @Prop({ default: 'Weak', enum: ['Weak', 'Medium', 'Strong'] })
    status: string;

    @Prop()
    lastAttemptAt: Date;

    @Prop()
    nextRevisionAt: Date;
}

export const UserTopicStatsSchema = SchemaFactory.createForClass(UserTopicStats);

// Compound index for fast lookup
UserTopicStatsSchema.index({ userId: 1, topicId: 1 }, { unique: true });
