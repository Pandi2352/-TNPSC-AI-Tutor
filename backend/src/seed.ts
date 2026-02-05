import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SyllabusService } from './syllabus/syllabus.service';
import { PracticeService } from './practice/practice.service';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);
    const syllabusService = app.get(SyllabusService);
    const practiceService = app.get(PracticeService);

    console.log('Cleaning up database...');
    // @ts-ignore
    await syllabusService.examModel.deleteMany({});
    // @ts-ignore
    await syllabusService.subjectModel.deleteMany({});
    // @ts-ignore
    await syllabusService.topicModel.deleteMany({});
    // @ts-ignore
    await practiceService.questionModel.deleteMany({});
    // @ts-ignore
    await practiceService.sessionModel.deleteMany({});
    // @ts-ignore
    await practiceService.attemptModel.deleteMany({});

    console.log('Seeding TNPSC Syllabus...');

    // 1. Create Exam
    const group4 = await syllabusService.createExam({
        name: 'TNPSC Group 4',
        description: 'Junior Assistant, VAO, Typist and Steno-Typist',
    });

    // 2. Create Subjects
    const subjects = [
        { name: 'General Science', order: 1 },
        { name: 'History and Culture of India', order: 2 },
        { name: 'Indian Polity', order: 3 },
        { name: 'Geography of India', order: 4 },
    ];

    for (const s of subjects) {
        const subject = await syllabusService.createSubject({
            examId: group4._id,
            name: s.name,
            order: s.order,
        });

        // 3. Create Topics for each subject
        if (s.name === 'General Science') {
            const topic1 = await syllabusService.createTopic({
                subjectId: subject._id,
                name: 'Nature of Universe',
                order: 1,
                notes: { en: 'Physics - Nature of Universe notes...', ta: 'அண்டத்தின் இயல்பு...', mix: 'Nature of Universe properties explanation...' }
            });

            // Seed questions for Topic 1
            await practiceService.createQuestion({
                topicId: topic1._id,
                questionText: 'Which theory explains the origin of the universe?',
                options: ['Big Bang Theory', 'Steady State Theory', 'Pulsating Theory', 'Nebular Hypothesis'],
                correctOption: 0,
                explanation: 'The Big Bang Theory is the prevailing cosmological model for the observable universe.',
                difficulty: 'Easy'
            });

            await practiceService.createQuestion({
                topicId: topic1._id,
                questionText: 'What is the approximate age of the universe?',
                options: ['4.5 billion years', '10 billion years', '13.8 billion years', '20 billion years'],
                correctOption: 2,
                explanation: 'The universe is estimated to be approximately 13.8 billion years old.',
                difficulty: 'Medium'
            });

            await syllabusService.createTopic({
                subjectId: subject._id,
                name: 'General Scientific Laws',
                order: 2,
                notes: { en: 'Scientific Laws notes...', ta: 'பொது அறிவியல் விதிகள்...', mix: 'Laws of science explanation...' }
            });
        }

        if (s.name === 'Indian Polity') {
            const topic2 = await syllabusService.createTopic({
                subjectId: subject._id,
                name: 'Constitution of India',
                order: 1,
                notes: { en: 'Preamble, Salient features...', ta: 'இந்திய அரசியலமைப்பு...', mix: 'Constitution overview...' }
            });

            // Seed questions for Topic 2
            await practiceService.createQuestion({
                topicId: topic2._id,
                questionText: 'Who is the "Father of the Indian Constitution"?',
                options: ['Jawaharlal Nehru', 'Dr. B.R. Ambedkar', 'Mahatma Gandhi', 'Sardar Vallabhbhai Patel'],
                correctOption: 1,
                explanation: 'Dr. B.R. Ambedkar was the chairman of the drafting committee and is known as the father of the Indian Constitution.',
                difficulty: 'Easy'
            });
        }
    }

    console.log('Seeding Completed!');
    await app.close();
}

bootstrap();
