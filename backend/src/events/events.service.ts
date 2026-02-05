import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserEvent, UserEventDocument } from './schemas/event.schema';
import { CreateEventDto } from './dto/event.dto';
import { AnalyticsService } from '../analytics/analytics.service';

@Injectable()
export class EventsService {
    constructor(
        @InjectModel(UserEvent.name) private eventModel: Model<UserEventDocument>,
        private analyticsService: AnalyticsService,
    ) { }

    async create(userId: string, createEventDto: CreateEventDto): Promise<UserEventDocument> {
        const event = new this.eventModel({
            ...createEventDto,
            userId: new Types.ObjectId(userId),
            topicId: new Types.ObjectId(createEventDto.topicId),
        });
        const savedEvent = await event.save();

        if (createEventDto.eventType === 'SCROLL_75') {
            await this.analyticsService.calculateAndSaveMastery(userId, createEventDto.topicId);
        }

        return savedEvent;
    }

    async findByUser(userId: string) {
        return this.eventModel.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).exec();
    }
}
