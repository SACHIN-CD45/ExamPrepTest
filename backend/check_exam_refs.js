import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkExamsRef() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  const id1 = new mongoose.Types.ObjectId('6a958ea54ff059b27c5c6173');
  const id2 = new mongoose.Types.ObjectId('6a958f6d4ff059b27c5c6264');

  const exams1 = await db.collection('exams').find({
    $or: [{ categoryId: id1 }, { categoryIds: id1 }]
  }).toArray();

  const exams2 = await db.collection('exams').find({
    $or: [{ categoryId: id2 }, { categoryIds: id2 }]
  }).toArray();

  console.log('Exams referencing ID1 (ssc-exams):');
  exams1.forEach(e => console.log(`  - Exam: "${e.name}" (ID: ${e._id}, categoryIds: ${JSON.stringify(e.categoryIds)})`));

  console.log('Exams referencing ID2 (ssc-exams-hub):');
  exams2.forEach(e => console.log(`  - Exam: "${e.name}" (ID: ${e._id}, categoryIds: ${JSON.stringify(e.categoryIds)})`));

  await mongoose.disconnect();
}

checkExamsRef().catch(console.error);
