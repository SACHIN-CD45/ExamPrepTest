import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function checkEveryCollectionForRefs() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  const id1 = '6a958ea54ff059b27c5c6173';
  const id2 = '6a958f6d4ff059b27c5c6264';
  const objId1 = new mongoose.Types.ObjectId(id1);
  const objId2 = new mongoose.Types.ObjectId(id2);

  console.log(`Checking all ${collections.length} collections for references to:\n ID1: ${id1}\n ID2: ${id2}\n`);

  for (const col of collections) {
    const colName = col.name;
    const c = db.collection(colName);
    const count1 = await c.countDocuments({
      $or: [
        { categoryId: objId1 },
        { categoryId: id1 },
        { categoryIds: objId1 },
        { categoryIds: id1 },
        { parentId: objId1 },
        { parentId: id1 }
      ]
    });
    const count2 = await c.countDocuments({
      $or: [
        { categoryId: objId2 },
        { categoryId: id2 },
        { categoryIds: objId2 },
        { categoryIds: id2 },
        { parentId: objId2 },
        { parentId: id2 }
      ]
    });

    if (count1 > 0 || count2 > 0) {
      console.log(`Collection "${colName}": ID1 refs = ${count1}, ID2 refs = ${count2}`);
    }
  }

  console.log('Search complete.');
  await mongoose.disconnect();
}

checkEveryCollectionForRefs().catch(console.error);
