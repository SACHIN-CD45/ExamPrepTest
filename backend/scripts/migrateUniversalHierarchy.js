import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

import { Category } from '../models/Category.js';
import { PreparationGroup } from '../models/PreparationGroup.js';
import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Question } from '../models/Question.js';

async function migrate() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/examprep';
  console.log('🔄 Connecting to MongoDB for Universal EdTech Hierarchy Migration...');
  await mongoose.connect(mongoUri);
  console.log('✅ Connected to MongoDB!');

  try {
    // ── 1. ENSURE ROOT CATEGORIES ──
    const rootCategoriesData = [
      { name: 'Competitive Exams', slug: 'competitive-exams', icon: 'Landmark', sortOrder: 1 },
      { name: 'School & Board Exams', slug: 'school-board-exams', icon: 'GraduationCap', sortOrder: 2 },
      { name: 'State & Police Exams', slug: 'state-police-exams', icon: 'ShieldCheck', sortOrder: 3 },
      { name: 'Engineering & Medical', slug: 'engineering-medical', icon: 'Sparkles', sortOrder: 4 },
      { name: 'College & University Entrance', slug: 'college-entrance', icon: 'BookOpen', sortOrder: 5 }
    ];

    const categoryMap = new Map(); // slug -> Category doc
    for (const rCat of rootCategoriesData) {
      let doc = await Category.findOne({ slug: rCat.slug });
      if (!doc) {
        doc = await Category.create({ ...rCat, parentId: null, isActive: true });
        console.log(`✨ Created Root Category: ${doc.name}`);
      }
      categoryMap.set(rCat.slug, doc);
    }

    const competitiveCat = categoryMap.get('competitive-exams') || (await Category.findOne());
    const schoolCat = categoryMap.get('school-board-exams') || competitiveCat;
    const stateCat = categoryMap.get('state-police-exams') || competitiveCat;

    // ── 2. SEED / NORMALIZE PREPARATION GROUPS ──
    const standardGroups = [
      { categoryId: competitiveCat._id, name: 'Banking & Insurance', slug: 'banking-insurance', icon: 'BankIcon', sortOrder: 1 },
      { categoryId: competitiveCat._id, name: 'Staff Selection Commission (SSC)', slug: 'ssc', icon: 'Award', sortOrder: 2 },
      { categoryId: competitiveCat._id, name: 'Railways (RRB)', slug: 'railways-rrb', icon: 'Train', sortOrder: 3 },
      { categoryId: competitiveCat._id, name: 'Civil Services (UPSC)', slug: 'civil-services-upsc', icon: 'Landmark', sortOrder: 4 },
      { categoryId: schoolCat._id, name: 'CBSE Class 10', slug: 'cbse-class-10', icon: 'School', sortOrder: 5 },
      { categoryId: schoolCat._id, name: 'CBSE Class 12', slug: 'cbse-class-12', icon: 'GraduationCap', sortOrder: 6 },
      { categoryId: schoolCat._id, name: 'ICSE & State Boards', slug: 'state-boards', icon: 'BookOpen', sortOrder: 7 },
      { categoryId: stateCat._id, name: 'State PSC & Police', slug: 'state-psc-police', icon: 'ShieldCheck', sortOrder: 8 }
    ];

    const groupMap = new Map(); // slug -> PreparationGroup doc
    for (const grp of standardGroups) {
      let doc = await PreparationGroup.findOne({ slug: grp.slug });
      if (!doc) {
        doc = await PreparationGroup.create(grp);
        console.log(`✨ Created Preparation Group: ${doc.name}`);
      }
      groupMap.set(grp.slug, doc);
    }

    // ── 3. UPDATE EXAMS WITH ENABLED MODULES & LEVEL DISTRIBUTIONS & GROUP ──
    const exams = await Exam.find();
    console.log(`🔍 Inspecting ${exams.length} Exams for Module & Group configuration...`);

    for (const exam of exams) {
      let changed = false;
      const examNameLower = (exam.name || '').toLowerCase();

      // Determine group
      if (!exam.groupId) {
        if (examNameLower.includes('bank') || examNameLower.includes('ibps') || examNameLower.includes('sbi') || examNameLower.includes('rbi')) {
          exam.groupId = groupMap.get('banking-insurance')?._id;
          changed = true;
        } else if (examNameLower.includes('ssc') || examNameLower.includes('cgl') || examNameLower.includes('chsl') || examNameLower.includes('mts')) {
          exam.groupId = groupMap.get('ssc')?._id;
          changed = true;
        } else if (examNameLower.includes('rail') || examNameLower.includes('rrb') || examNameLower.includes('ntpc')) {
          exam.groupId = groupMap.get('railways-rrb')?._id;
          changed = true;
        } else if (examNameLower.includes('upsc') || examNameLower.includes('ias') || examNameLower.includes('nda') || examNameLower.includes('cds')) {
          exam.groupId = groupMap.get('civil-services-upsc')?._id;
          changed = true;
        } else if (examNameLower.includes('class 10') || examNameLower.includes('10th')) {
          exam.groupId = groupMap.get('cbse-class-10')?._id;
          changed = true;
        } else if (examNameLower.includes('class 12') || examNameLower.includes('12th')) {
          exam.groupId = groupMap.get('cbse-class-12')?._id;
          changed = true;
        } else {
          // Default to first group
          exam.groupId = groupMap.get('ssc')?._id || groupMap.get('banking-insurance')?._id;
          changed = true;
        }
      }

      // Ensure enabledModules
      if (!exam.enabledModules || !exam.enabledModules.practice) {
        const isSchoolExam = examNameLower.includes('class 10') || examNameLower.includes('class 12') || examNameLower.includes('board');
        exam.enabledModules = {
          practice: { enabled: true },
          topicPractice: { enabled: true },
          chapterTests: { enabled: isSchoolExam }, // True for school, false for competitive by default
          subjectTests: { enabled: true },
          mockTests: { enabled: true },
          testSeries: { enabled: true },
          notes: { enabled: true },
          syllabus: { enabled: true },
          pyq: { enabled: true },
          liveTests: { enabled: !isSchoolExam },
          analytics: { enabled: true }
        };
        changed = true;
      }

      // Ensure levelDistributions
      if (!exam.levelDistributions || !exam.levelDistributions.level1) {
        exam.levelDistributions = {
          level1: { easy: 70, medium: 30, hard: 0 },
          level2: { easy: 30, medium: 50, hard: 20 },
          level3: { easy: 0, medium: 50, hard: 50 }
        };
        changed = true;
      }

      if (changed) {
        await exam.save();
        console.log(`✅ Configured Exam: ${exam.name} [Group: ${exam.groupId ? 'Linked' : 'None'}]`);
      }
    }

    // ── 4. POPULATE CHAPTERS & TOPICS FROM DISTINCT QUESTION TOPICS ──
    const subjects = await Subject.find();
    for (const sub of subjects) {
      const distinctTopics = await Question.distinct('topic', { subjectId: sub._id });
      const validTopics = distinctTopics.filter(t => t && t.trim().length > 1);

      if (validTopics.length > 0) {
        // Create an umbrella Chapter or use topic as Chapter
        let defaultChapter = await Chapter.findOne({ subjectId: sub._id, slug: 'core-concepts' });
        if (!defaultChapter) {
          defaultChapter = await Chapter.create({
            subjectId: sub._id,
            name: `${sub.name} - Core Foundations`,
            slug: 'core-concepts',
            sortOrder: 1
          });
        }

        for (const topicStr of validTopics) {
          const cleanName = topicStr.trim();
          const cleanSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'topic-1';
          
          let topicDoc = await Topic.findOne({ chapterId: defaultChapter._id, slug: cleanSlug });
          if (!topicDoc) {
            topicDoc = await Topic.create({
              chapterId: defaultChapter._id,
              subjectId: sub._id,
              name: cleanName,
              slug: cleanSlug,
              sortOrder: 1
            });
          }

          // Link questions with this topic string
          await Question.updateMany(
            { subjectId: sub._id, topic: topicStr, chapterId: null },
            { $set: { chapterId: defaultChapter._id, topicId: topicDoc._id } }
          );
        }
      }
    }

    console.log('🎉 Migration to Universal EdTech Hierarchy Complete!');
  } catch (err) {
    console.error('❌ Migration error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB.');
  }
}

migrate();
