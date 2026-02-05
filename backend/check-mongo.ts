import { MongoClient } from 'mongodb';

async function checkData() {
    const client = new MongoClient('mongodb://localhost:27017');
    try {
        await client.connect();
        const db = client.db('tnpsc-ai-tutor');

        const exams = await db.collection('exams').find({}).toArray();
        console.log('Exams found:', exams.length);
        if (exams.length > 0) {
            console.log('First exam:', exams[0].name);
            const subjects = await db.collection('subjects').find({ examId: exams[0]._id }).toArray();
            console.log('Subjects for this exam:', subjects.length);
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await client.close();
    }
}

checkData();
