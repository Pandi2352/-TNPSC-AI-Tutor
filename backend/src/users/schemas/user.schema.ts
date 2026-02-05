import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    password: string;

    @Prop({ required: true })
    name: string;

    @Prop({ type: String, default: null })
    targetExamName: string;

    @Prop({ type: String, default: 'en', enum: ['en', 'ta', 'mix'] })
    preferredLanguage: string;

    @Prop({ type: Boolean, default: false })
    setupCompleted: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
