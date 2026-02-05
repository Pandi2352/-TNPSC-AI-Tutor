import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEventDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    topicId: string;

    @ApiProperty({ enum: ['VIEW', 'SCROLL_75', 'BOOKMARK', 'SWITCH_LANGUAGE', 'DOUBT'] })
    @IsEnum(['VIEW', 'SCROLL_75', 'BOOKMARK', 'SWITCH_LANGUAGE', 'DOUBT'])
    eventType: string;

    @ApiProperty({ required: false })
    @IsOptional()
    metadata?: any;
}
