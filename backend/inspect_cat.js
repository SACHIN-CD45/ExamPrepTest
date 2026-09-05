import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function inspectCategoryUsage() {
  await mongoose.connect(process.env.MONGODB_URI);

  const id1 = new mongoose.Types.ObjectId('6a958ea54ff059b27c5c6173');
  const id2 = new mongoose.Types.ObjectId('6a958f6d4ff059b27c5c6264');

  const PreparationGroup = mongoose.model('PreparationGroup', new mongoose.Schema({}, { strict: false }));
  const Exam = mongoose.model('Exam', new mongoose.Schema({}, { strict: false }));
  const Test = mongoose.model('Test', new mongoose.Schema({}, { strict: false }));

  const groups1 = await PreparationGroup.find({ categoryId: id1 }).lean();
  const groups2 = await PreparationGroup.find({ categoryId: id2 }).lean();

  const exams1 = await Exam.find({ categoryId: id1 }).lean();
  const exams2 = await Exam.find({ categoryId: id2 }).lean();

  const tests1 = await Test.find({ categoryId: id1 }).lean();
  const tests2 = await Test.find({ categoryId: id2 }).lean();

  console.log(`\nUsage of ID1 (6a958ea54ff059b27c5c6173 - ssc-exams):`);
  console.log(`  Prep Groups: ${groups1.length}`);
  console.log(`  Exams: ${exams1.length}`);
  console.log(`  Tests: ${tests1.length}`);

  console.log(`\nUsage of ID2 (6a958f6d4ff059b27c5c6264 - ssc-exams-hub):`);
  console.log(`  Prep Groups: ${groups2.length}`);
  console.log(`  Exams: ${exams2.length}`);
  console.log(`  Tests: ${tests2.length}`);

  // Also check top-level categories vs sub-categories:
  // How does the app display categories?
  const Category = mongoose.model('Category', new mongoose.Schema({}, { strict: false }));
  const allCats = await Category.find({}).lean();
  console.log('\nParent Category hierarchy inspection:');
  const parentCats = allCats.filter(c => !c.parentId);
  const childCats = allCats.filter(c => c.parentId);
  console.log(`  Top-level categories (no parentId): ${parentCats.length}`);
  console.log(`  Sub-categories (with parentId): ${childCats.length}`);

  parentCats.forEach(p => {
    const children = allCats.filter(c => String(c.parentId) === String(p._id));
    console.log(`  - ${p.name} (Slug: ${p.slug}) -> ${children.length} subcategories`);
  });

  await mongoose.disconnect();
}

inspectCategoryUsage().catch(console.error);
