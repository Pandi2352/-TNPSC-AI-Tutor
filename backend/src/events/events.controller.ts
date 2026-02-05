import { Controller, Post, Body, UseGuards, Request, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/event.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('events')
@Controller('events')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EventsController {
    constructor(private eventsService: EventsService) { }

    @Post()
    @ApiOperation({ summary: 'Log a user event (VIEW, SCROLL, etc)' })
    create(@Request() req: any, @Body() createEventDto: CreateEventDto) {
        return this.eventsService.create(req.user.userId, createEventDto);
    }

    @Get()
    @ApiOperation({ summary: 'Get current user event history' })
    getMyEvents(@Request() req: any) {
        return this.eventsService.findByUser(req.user.userId);
    }
}
