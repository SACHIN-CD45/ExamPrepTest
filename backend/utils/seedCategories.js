/**
 * Seed Script: Comprehensive Category Hierarchy
 * Creates the full category tree for the Examlyn EdTech platform
 * 
 * Run: node backend/utils/seedCategories.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/examlyn';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  type: { type: String, default: 'central' },
  level: { type: Number, default: 1 },
  sortOrder: { type: Number, default: 1 },
  icon: { type: String, default: 'Folder' },
  description: { type: String, default: '' },
  board: { type: String, default: '' },
  classStandard: { type: String, default: '' },
  stream: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

async function createCategory(data) {
  const existing = await Category.findOne({ slug: data.slug });
  if (existing) {
    console.log(`  ⏭  Already exists: ${data.name} (${data.slug})`);
    return existing;
  }
  const cat = await Category.create(data);
  console.log(`  ✅ Created: ${data.name} (${data.slug})`);
  return cat;
}

async function seed() {
  console.log('\n🌱 Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected!\n');

  // ════════════════════════════════════════
  // ROOT DOMAIN 1: SCHOOL EDUCATION
  // ════════════════════════════════════════
  console.log('📚 Creating SCHOOL EDUCATION hierarchy...');
  const school = await createCategory({
    name: 'School Education', slug: 'school', parentId: null,
    type: 'schooling', level: 0, sortOrder: 1, icon: 'School',
    description: 'Class 9th to 12th • All State & National Boards'
  });

  // Classes
  const class9 = await createCategory({
    name: 'Class 9', slug: 'class-9', parentId: school._id,
    type: 'schooling', level: 1, sortOrder: 1, icon: 'BookOpen',
    classStandard: '9', description: 'Foundations, NCERT Tests & Science/Maths'
  });
  const class10 = await createCategory({
    name: 'Class 10', slug: 'class-10', parentId: school._id,
    type: 'schooling', level: 1, sortOrder: 2, icon: 'BookOpen',
    classStandard: '10', description: 'Board Exam Preparation & Chapter PYQs'
  });
  const class11 = await createCategory({
    name: 'Class 11', slug: 'class-11', parentId: school._id,
    type: 'schooling', level: 1, sortOrder: 3, icon: 'BookOpen',
    classStandard: '11', description: 'Stream Selection & Competitive Base'
  });
  const class12 = await createCategory({
    name: 'Class 12', slug: 'class-12', parentId: school._id,
    type: 'schooling', level: 1, sortOrder: 4, icon: 'BookOpen',
    classStandard: '12', description: 'Senior Board Mocks & Sample Papers'
  });

  // Boards for each class
  const boardData = [
    { name: 'CBSE Board', slug: 'cbse', board: 'CBSE', desc: 'Central Board of Secondary Education' },
    { name: 'ICSE / ISC Board', slug: 'icse', board: 'ICSE', desc: 'Council for the Indian School Certificate' },
    { name: 'UP Board (UPMSP)', slug: 'up-board', board: 'UP Board', desc: 'Uttar Pradesh Madhyamik Shiksha Parishad' },
    { name: 'Bihar Board (BSEB)', slug: 'bihar-board', board: 'Bihar Board', desc: 'Bihar School Examination Board' },
    { name: 'MP Board (MPBSE)', slug: 'mp-board', board: 'MP Board', desc: 'Madhya Pradesh Board of Secondary Education' },
    { name: 'Rajasthan Board (RBSE)', slug: 'rajasthan-board', board: 'Rajasthan Board', desc: 'Board of Secondary Education Rajasthan' }
  ];

  for (const cls of [class9, class10, class11, class12]) {
    for (const [i, bd] of boardData.entries()) {
      const boardCat = await createCategory({
        name: `${cls.name} - ${bd.name}`, slug: `${cls.slug}-${bd.slug}`,
        parentId: cls._id, type: 'schooling', level: 2, sortOrder: i + 1,
        icon: 'School', board: bd.board, classStandard: cls.classStandard,
        description: `${cls.name} ${bd.desc}`
      });

      // Streams only for Class 11 & 12
      if (cls.classStandard === '11' || cls.classStandard === '12') {
        const streamData = [
          { name: 'Science (PCM)', slug: 'pcm', stream: 'Science PCM', subjects: 'Physics, Chemistry, Mathematics' },
          { name: 'Science (PCB)', slug: 'pcb', stream: 'Science PCB', subjects: 'Physics, Chemistry, Biology' },
          { name: 'Commerce', slug: 'commerce', stream: 'Commerce', subjects: 'Accountancy, Business Studies, Economics' },
          { name: 'Arts & Humanities', slug: 'arts', stream: 'Arts', subjects: 'History, Political Science, Geography' }
        ];
        for (const [j, st] of streamData.entries()) {
          await createCategory({
            name: `${cls.name} ${bd.name} - ${st.name}`, 
            slug: `${cls.slug}-${bd.slug}-${st.slug}`,
            parentId: boardCat._id, type: 'schooling', level: 3, sortOrder: j + 1,
            icon: 'BookOpen', board: bd.board, classStandard: cls.classStandard, stream: st.stream,
            description: `${st.subjects}`
          });
        }
      }
    }
  }

  // ════════════════════════════════════════
  // ROOT DOMAIN 2: COLLEGE & ENTRANCE
  // ════════════════════════════════════════
  console.log('\n🎓 Creating COLLEGE & ENTRANCE hierarchy...');
  const college = await createCategory({
    name: 'College & Entrance', slug: 'college', parentId: null,
    type: 'college', level: 0, sortOrder: 2, icon: 'GraduationCap',
    description: 'NEET UG, JEE Main/Adv, CUET, CLAT & MBA Entrance'
  });

  const collegeExams = [
    { name: 'NEET UG', slug: 'neet-ug', desc: 'National Eligibility Entrance Test (Medical)' },
    { name: 'JEE Main', slug: 'jee-main', desc: 'Joint Entrance Examination (Engineering)' },
    { name: 'JEE Advanced', slug: 'jee-advanced', desc: 'IIT Entrance Exam' },
    { name: 'CUET UG', slug: 'cuet-ug', desc: 'Common University Entrance Test' },
    { name: 'CLAT', slug: 'clat', desc: 'Common Law Admission Test' },
    { name: 'CAT / MBA Entrance', slug: 'cat-mba', desc: 'Common Admission Test for IIMs' }
  ];
  for (const [i, exam] of collegeExams.entries()) {
    await createCategory({
      name: exam.name, slug: exam.slug, parentId: college._id,
      type: 'college', level: 1, sortOrder: i + 1, icon: 'GraduationCap',
      description: exam.desc
    });
  }

  // ════════════════════════════════════════
  // ROOT DOMAIN 3: CENTRAL GOVERNMENT
  // ════════════════════════════════════════
  console.log('\n🏛️ Creating CENTRAL GOVERNMENT hierarchy...');
  const central = await createCategory({
    name: 'Central Govt Exams', slug: 'central-govt', parentId: null,
    type: 'central', level: 0, sortOrder: 3, icon: 'Building2',
    description: 'SSC CGL, CHSL, MTS, GD, Railway NTPC & Group D'
  });

  const centralExams = [
    { name: 'SSC CGL', slug: 'ssc-cgl', desc: 'Combined Graduate Level (Tier-I & Tier-II)' },
    { name: 'SSC CHSL', slug: 'ssc-chsl', desc: 'Combined Higher Secondary Level' },
    { name: 'SSC MTS', slug: 'ssc-mts', desc: 'Multi-Tasking Staff' },
    { name: 'SSC GD Constable', slug: 'ssc-gd', desc: 'General Duty Constable' },
    { name: 'Railway NTPC', slug: 'rrb-ntpc', desc: 'Non-Technical Popular Categories' },
    { name: 'Railway Group D', slug: 'rrb-group-d', desc: 'Level 1 Posts' },
    { name: 'Railway ALP', slug: 'rrb-alp', desc: 'Assistant Loco Pilot & Technician' }
  ];
  for (const [i, exam] of centralExams.entries()) {
    await createCategory({
      name: exam.name, slug: exam.slug, parentId: central._id,
      type: 'central', level: 1, sortOrder: i + 1, icon: 'Building2',
      description: exam.desc
    });
  }

  // ════════════════════════════════════════
  // ROOT DOMAIN 4: BANKING & INSURANCE
  // ════════════════════════════════════════
  console.log('\n🏦 Creating BANKING & INSURANCE hierarchy...');
  const banking = await createCategory({
    name: 'Banking & Insurance', slug: 'banking', parentId: null,
    type: 'banking', level: 0, sortOrder: 4, icon: 'Landmark',
    description: 'SBI PO/Clerk, IBPS PO/Clerk, RRB & RBI Grade B'
  });

  const bankingExams = [
    { name: 'SBI PO', slug: 'sbi-po', desc: 'State Bank of India Probationary Officer' },
    { name: 'SBI Clerk', slug: 'sbi-clerk', desc: 'Junior Associate Clerical Cadre' },
    { name: 'IBPS PO', slug: 'ibps-po', desc: 'Institute of Banking Personnel Selection' },
    { name: 'IBPS Clerk', slug: 'ibps-clerk', desc: 'Public Sector Banks Clerk' },
    { name: 'IBPS RRB Officer', slug: 'ibps-rrb', desc: 'Regional Rural Banks' },
    { name: 'RBI Grade B', slug: 'rbi-grade-b', desc: 'Reserve Bank of India Officers' }
  ];
  for (const [i, exam] of bankingExams.entries()) {
    await createCategory({
      name: exam.name, slug: exam.slug, parentId: banking._id,
      type: 'banking', level: 1, sortOrder: i + 1, icon: 'Landmark',
      description: exam.desc
    });
  }

  // ════════════════════════════════════════
  // ROOT DOMAIN 5: POLICE & DEFENCE
  // ════════════════════════════════════════
  console.log('\n🛡️ Creating POLICE & DEFENCE hierarchy...');
  const police = await createCategory({
    name: 'Police & Defence', slug: 'police', parentId: null,
    type: 'police', level: 0, sortOrder: 5, icon: 'ShieldCheck',
    description: 'UP Police, Delhi Police, Bihar Police, NDA, CDS & Agniveer'
  });

  const policeExams = [
    { name: 'UP Police Constable', slug: 'up-police', desc: 'Uttar Pradesh Police Recruitment' },
    { name: 'UP Police SI (Daroga)', slug: 'up-police-si', desc: 'Sub-Inspector Recruitment Exam' },
    { name: 'Delhi Police Constable', slug: 'delhi-police', desc: 'Executive Constable Exam' },
    { name: 'Bihar Police Constable', slug: 'bihar-police', desc: 'CSBC Bihar Police Recruitment' },
    { name: 'Gujarat Police', slug: 'gujarat-police', desc: 'Gujarat State Police Recruitment' },
    { name: 'Rajasthan Police', slug: 'rajasthan-police', desc: 'Rajasthan State Police Constable' },
    { name: 'MP Police Constable', slug: 'mp-police', desc: 'Madhya Pradesh Police Recruitment' },
    { name: 'NDA', slug: 'nda', desc: 'National Defence Academy (Army, Navy & Air Force)' },
    { name: 'CDS', slug: 'cds', desc: 'Combined Defence Services (IMA, INA, AFA & OTA)' },
    { name: 'Agniveer (Army/Navy/AF)', slug: 'agniveer', desc: 'Indian Armed Forces Agniveer Scheme' }
  ];
  for (const [i, exam] of policeExams.entries()) {
    await createCategory({
      name: exam.name, slug: exam.slug, parentId: police._id,
      type: 'police', level: 1, sortOrder: i + 1, icon: 'ShieldCheck',
      description: exam.desc
    });
  }

  // ════════════════════════════════════════
  // ROOT DOMAIN 6: STATE PSC & TEACHING
  // ════════════════════════════════════════
  console.log('\n🏅 Creating STATE PSC & TEACHING hierarchy...');
  const statePsc = await createCategory({
    name: 'State PSC & Teaching', slug: 'state-psc', parentId: null,
    type: 'state', level: 0, sortOrder: 6, icon: 'Award',
    description: 'BPSC, UPPSC, MPPSC, RAS, CTET & State TETs'
  });

  const stateExams = [
    { name: 'BPSC CCE', slug: 'bpsc', desc: 'Bihar Public Service Commission – Combined Competitive Examination' },
    { name: 'UPPSC PCS', slug: 'uppsc', desc: 'Uttar Pradesh Public Service Commission' },
    { name: 'MPPSC State Service', slug: 'mppsc', desc: 'Madhya Pradesh Public Service Commission' },
    { name: 'RAS / RTS (Rajasthan)', slug: 'ras', desc: 'Rajasthan Administrative Service' },
    { name: 'UKPSC', slug: 'ukpsc', desc: 'Uttarakhand Public Service Commission' },
    { name: 'JPSC', slug: 'jpsc', desc: 'Jharkhand Public Service Commission' },
    { name: 'CTET Paper 1 & 2', slug: 'ctet', desc: 'Central Teacher Eligibility Test' },
    { name: 'UPTET / Super TET', slug: 'uptet', desc: 'UP State Teacher Eligibility Test' }
  ];
  for (const [i, exam] of stateExams.entries()) {
    await createCategory({
      name: exam.name, slug: exam.slug, parentId: statePsc._id,
      type: 'state', level: 1, sortOrder: i + 1, icon: 'Award',
      description: exam.desc
    });
  }

  // ════════════════════════════════════════
  // SUMMARY
  // ════════════════════════════════════════
  const total = await Category.countDocuments();
  console.log(`\n🎉 Seeding Complete! Total categories in DB: ${total}`);
  console.log('   Root domains: 6 (School, College, Central, Banking, Police, State PSC)');
  console.log('   School includes: 4 classes × 6 boards = 24 board categories');
  console.log('   + Class 11/12 streams: 2 classes × 6 boards × 4 streams = 48 stream categories');
  
  await mongoose.disconnect();
  console.log('✅ MongoDB disconnected.\n');
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
