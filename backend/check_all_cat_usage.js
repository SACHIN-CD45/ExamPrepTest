import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkAllCategoryUsage() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  const categories = await db.collection('categories').find({}).toArray();

  for (const cat of categories) {
    const catId = cat._id;
    const catIdStr = String(catId);

    const examCount = await db.collection('exams').countDocuments({
      $or: [{ categoryId: catId }, { categoryId: catIdStr }, { categoryIds: catId }, { categoryIds: catIdStr }]
    });

    const testCount = await db.collection('tests').countDocuments({
      $or: [{ categoryId: catId }, { categoryId: catIdStr }, { categoryIds: catId }, { categoryIds: catIdStr }]
    });

    const groupCount = await db.collection('preparationgroups').countDocuments({
      $or: [{ categoryId: catId }, { categoryId: catIdStr }]
    });

    const childCount = await db.collection('categories').countDocuments({
      $or: [{ parentId: catId }, { parentId: catIdStr }]
    });

    console.log(`[${cat.slug}] "${cat.name}" -> Exams: ${examCount}, Tests: ${testCount}, PrepGroups: ${groupCount}, Children: ${childCount}`);
  }

  await mongoose.disconnect();
}

checkAllCategoryUsage().catch(console.error);
