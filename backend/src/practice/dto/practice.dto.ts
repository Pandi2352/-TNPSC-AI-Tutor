import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StartSessionDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    topicId: string;

    @ApiProperty({ required: false })
    @IsNumber()
    count?: number;
}

export class SubmitAttemptDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    sessionId: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    questionId: string;

    @ApiProperty()
    @IsNumber()
    selectedOption: number;

    @ApiProperty()
    @IsNumber()
    timeSpentSeconds: number;
}

export class ReplayMistakeAttemptDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    questionId: string;

    @ApiProperty()
    @IsNumber()
    selectedOption: number;

    @ApiProperty({ required: false, default: 15 })
    @IsOptional()
    @IsNumber()
    timeSpentSeconds?: number;
}
