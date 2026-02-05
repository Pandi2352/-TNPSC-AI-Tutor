import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class Eli5Dto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    topicId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    topicName?: string;

    @ApiProperty({
        description: 'Complex paragraph or section from notes',
    })
    @IsString()
    @IsNotEmpty()
    sectionText: string;

    @ApiPropertyOptional({
        description: 'Optional analogy preference such as Cinema, Farming, Politics',
    })
    @IsOptional()
    @IsString()
    analogyPreference?: string;

    @ApiPropertyOptional({ enum: ['en', 'ta', 'mix'] })
    @IsOptional()
    @IsString()
    language?: string;
}

export class StartInterviewDto {
    @ApiPropertyOptional({
        description: 'Target exam name; if omitted, user target exam is used',
    })
    @IsOptional()
    @IsString()
    examName?: string;
}

export class SubmitInterviewAnswerDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    sessionId: string;

    @ApiProperty({
        description: 'Candidate answer transcribed from voice or typed manually',
    })
    @IsString()
    @IsNotEmpty()
    answer: string;
}
