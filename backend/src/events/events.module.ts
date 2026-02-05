import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';
import { UserEvent, UserEventSchema } from './schemas/event.schema';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: UserEvent.name, schema: UserEventSchema }]),
        AnalyticsModule,
    ],
    providers: [EventsService],
    controllers: [EventsController],
    exports: [EventsService],
})
export class EventsModule { }
