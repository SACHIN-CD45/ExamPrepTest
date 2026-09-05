import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkReferencedCategories() {
  await mongoose.connect(process.env.MONGODB_URI);

  const Category = mongoose.model('Category', new mongoose.Schema({}, { strict: false }));
  const PreparationGroup = mongoose.model('PreparationGroup', new mongoose.Schema({}, { strict: false }));
  const Exam = mongoose.model('Exam', new mongoose.Schema({}, { strict: false }));
  const Test = mongoose.model('Test', new mongoose.Schema({}, { strict: false }));

  const categories = await Category.find({}).lean();
  const allCategoryIds = categories.map(c => String(c._id));

  const prepGroups = await PreparationGroup.find({}).lean();
  const exams = await Exam.find({}).lean();
  const tests = await Test.find({}).lean();

  console.log('--- PREPARATION GROUPS CATEGORY USAGE ---');
  prepGroups.forEach(g => {
    const cat = categories.find(c => String(c._id) === String(g.categoryId));
    console.log(`Group: "${g.name}" -> Category: "${cat ? cat.name : 'UNKNOWN (' + g.categoryId + ')'}" (CatID: ${g.categoryId})`);
  });

  console.log('\n--- EXAMS CATEGORY USAGE ---');
  const catExamCounts = {};
  exams.forEach(e => {
    const cat = categories.find(c => String(c._id) === String(e.categoryId));
    const cName = cat ? cat.name : `UNKNOWN (${e.categoryId})`;
    catExamCounts[cName] = (catExamCounts[cName] || 0) + 1;
  });
  console.log(catExamCounts);

  console.log('\n--- TESTS CATEGORY USAGE ---');
  const catTestCounts = {};
  tests.forEach(t => {
    const cat = categories.find(c => String(c._id) === String(t.categoryId));
    const cName = cat ? cat.name : `UNKNOWN (${t.categoryId})`;
    catTestCounts[cName] = (catTestCounts[cName] || 0) + 1;
  });
  console.log(catTestCounts);

  await mongoose.disconnect();
}

checkReferencedCategories().catch(console.error);
