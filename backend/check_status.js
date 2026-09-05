import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkCategoriesAndCrud() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas:', mongoose.connection.name);

  const Category = mongoose.model('Category', new mongoose.Schema({}, { strict: false }));
  const categories = await Category.find({}).lean();

  console.log(`\n========================================`);
  console.log(`TOTAL CATEGORIES IN DB: ${categories.length}`);
  console.log(`========================================`);

  const nameMap = new Map();
  const slugMap = new Map();
  const duplicates = [];

  categories.forEach((c, idx) => {
    const nameNorm = (c.name || '').trim().toLowerCase();
    const slugNorm = (c.slug || '').trim().toLowerCase();
    console.log(`[${idx + 1}] ID: ${c._id} | Name: "${c.name}" | Slug: "${c.slug}" | Status: "${c.status}"`);

    if (nameMap.has(nameNorm)) {
      duplicates.push({ type: 'DUPLICATE_NAME', name: c.name, id1: nameMap.get(nameNorm)._id, id2: c._id });
    } else {
      nameMap.set(nameNorm, c);
    }

    if (slugNorm && slugMap.has(slugNorm)) {
      duplicates.push({ type: 'DUPLICATE_SLUG', slug: c.slug, id1: slugMap.get(slugNorm)._id, id2: c._id });
    } else if (slugNorm) {
      slugMap.set(slugNorm, c);
    }
  });

  console.log(`\nDUPLICATE REPORT: ${duplicates.length === 0 ? 'ZERO DUPLICATES FOUND! ALL CLEAN!' : JSON.stringify(duplicates, null, 2)}`);

  // Also check PrepGroups
  const PreparationGroup = mongoose.model('PreparationGroup', new mongoose.Schema({}, { strict: false }));
  const groups = await PreparationGroup.find({}).lean();
  console.log(`\nTotal Preparation Groups: ${groups.length}`);
  const groupDuplicates = [];
  const groupMap = new Map();
  groups.forEach(g => {
    const gKey = `${(g.name || '').trim().toLowerCase()}_${String(g.categoryId)}`;
    if (groupMap.has(gKey)) {
      groupDuplicates.push({ name: g.name, id1: groupMap.get(gKey)._id, id2: g._id });
    } else {
      groupMap.set(gKey, g);
    }
  });
  console.log(`Preparation Group Duplicates: ${groupDuplicates.length}`);

  // Check Exams
  const Exam = mongoose.model('Exam', new mongoose.Schema({}, { strict: false }));
  const exams = await Exam.find({}).lean();
  console.log(`\nTotal Exams: ${exams.length}`);
  const examDuplicates = [];
  const examMap = new Map();
  exams.forEach(e => {
    const eKey = (e.name || '').trim().toLowerCase();
    if (examMap.has(eKey)) {
      examDuplicates.push({ name: e.name, id1: examMap.get(eKey)._id, id2: e._id });
    } else {
      examMap.set(eKey, e);
    }
  });
  console.log(`Exam Duplicates: ${examDuplicates.length}`);
  if (examDuplicates.length > 0) {
    console.log('Exam duplicates:', JSON.stringify(examDuplicates, null, 2));
  }

  await mongoose.disconnect();
}

checkCategoriesAndCrud().catch(console.error);
