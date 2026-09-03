import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Category } from '../models/Category.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

async function run() {
  try {
    console.log('Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected! Seeding School Education ecosystem...');

    // 1. Root Category: School Education
    let rootSchool = await Category.findOne({ slug: 'school' });
    if (!rootSchool) {
      rootSchool = await Category.create({
        name: 'School Education & Boards',
        slug: 'school',
        parentId: null,
        type: 'schooling',
        level: 1,
        sortOrder: 1,
        icon: 'School',
        description: 'Comprehensive K-12 education, national & state boards, chapter-wise MCQs and board exams.',
        isActive: true
      });
      console.log('Created Root: School Education & Boards');
    } else {
      console.log('Found Root:', rootSchool.name);
    }

    // 2. Class Levels
    const classConfigs = [
      {
        name: 'Class 9th (Foundations & NCERT)',
        slug: 'class-9th',
        classStandard: 'Class 9',
        sortOrder: 1,
        description: 'Class 9th foundational concepts, NCERT chapter tests for Science, Maths, Social Science & Hindi/English.',
        boards: ['CBSE Board', 'Bihar Board (BSEB)', 'UP Board (UPMSP)', 'State Board']
      },
      {
        name: 'Class 10th (Matric Board Exams)',
        slug: 'class-10th-matric',
        classStandard: 'Class 10',
        sortOrder: 2,
        description: 'Class 10th Board Exam blueprint, matric question banks, 50-question OMR tests and model papers.',
        boards: ['CBSE Board', 'Bihar Board (BSEB)', 'UP Board (UPMSP)', 'ICSE Board', 'State Board']
      },
      {
        name: 'Class 11th (Stream Foundation)',
        slug: 'class-11th',
        classStandard: 'Class 11',
        sortOrder: 3,
        description: 'Class 11th stream selection, fundamental theories & competitive base (NEET/JEE foundation).',
        streams: ['Science (PCM)', 'Science (PCB)', 'Commerce', 'Arts & Humanities']
      },
      {
        name: 'Class 12th (Inter / Senior Boards)',
        slug: 'class-12th-inter',
        classStandard: 'Class 12',
        sortOrder: 4,
        description: 'Class 12th Board examinations, Bihar Inter, CBSE Class 12, previous 10 years papers and mock series.',
        streams: ['Science (PCM)', 'Science (PCB)', 'Commerce', 'Arts & Humanities']
      }
    ];

    let count = 0;

    for (const cfg of classConfigs) {
      let classNode = await Category.findOne({ slug: cfg.slug });
      if (!classNode) {
        classNode = await Category.create({
          name: cfg.name,
          slug: cfg.slug,
          parentId: rootSchool._id,
          type: 'schooling',
          level: 2,
          sortOrder: cfg.sortOrder,
          icon: 'BookOpen',
          classStandard: cfg.classStandard,
          description: cfg.description,
          isActive: true
        });
        count++;
        console.log(`Created Class: ${cfg.name}`);
      }

      // Boards under Class 9 & 10
      if (cfg.boards) {
        for (let bIdx = 0; bIdx < cfg.boards.length; bIdx++) {
          const boardName = cfg.boards[bIdx];
          const bSlug = `${cfg.slug}-${boardName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          let boardNode = await Category.findOne({ slug: bSlug });
          if (!boardNode) {
            boardNode = await Category.create({
              name: `${boardName} - ${cfg.classStandard}`,
              slug: bSlug,
              parentId: classNode._id,
              type: 'schooling',
              level: 3,
              sortOrder: bIdx + 1,
              board: boardName,
              classStandard: cfg.classStandard,
              description: `Official syllabus, chapter-wise MCQs and mock papers for ${boardName} ${cfg.classStandard}.`,
              isActive: true
            });
            count++;
            console.log(`  Created Board: ${boardNode.name}`);
          }
        }
      }

      // Streams under Class 11 & 12
      if (cfg.streams) {
        for (let sIdx = 0; sIdx < cfg.streams.length; sIdx++) {
          const streamName = cfg.streams[sIdx];
          const sSlug = `${cfg.slug}-${streamName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          let streamNode = await Category.findOne({ slug: sSlug });
          if (!streamNode) {
            streamNode = await Category.create({
              name: `${cfg.classStandard} - ${streamName}`,
              slug: sSlug,
              parentId: classNode._id,
              type: 'schooling',
              level: 3,
              sortOrder: sIdx + 1,
              stream: streamName,
              classStandard: cfg.classStandard,
              description: `Core subjects, mock tests and study notes for ${cfg.classStandard} ${streamName}.`,
              isActive: true
            });
            count++;
            console.log(`  Created Stream: ${streamNode.name}`);
          }
        }
      }
    }

    console.log(`\n🎉 Done! Created/verified ${count} new category nodes in MongoDB Atlas.`);
    process.exit(0);
  } catch (err) {
    console.error('Error seeding school ecosystem:', err);
    process.exit(1);
  }
}

run();
