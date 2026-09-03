import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });
import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Subject } from '../models/Subject.js';
import { cacheEngine } from '../utils/cache.js';

const class9Questions = [
  {
    questionText: "What is the SI unit of acceleration?",
    questionTextHi: "त्वरण (Acceleration) का SI मात्रक क्या है?",
    options: [
      { id: "A", text: "m/s²", textHi: "मीटर/सेकंड² (m/s²)" },
      { id: "B", text: "m/s", textHi: "मीटर/सेकंड (m/s)" },
      { id: "C", text: "m·s", textHi: "मीटर·सेकंड" },
      { id: "D", text: "kg·m/s", textHi: "किग्रा·मीटर/सेकंड" }
    ],
    correctAnswer: "A",
    explanation: "Acceleration is rate of change of velocity: a = Δv/Δt = (m/s)/s = m/s²."
  },
  {
    questionText: "Which cell organelle is known as the 'Powerhouse of the cell'?",
    questionTextHi: "किस कोशिकांग को 'कोशिका का ऊर्जा गृह' (Powerhouse of the Cell) कहा जाता है?",
    options: [
      { id: "A", text: "Mitochondria", textHi: "माइटोकॉन्ड्रिया (Mitochondria)" },
      { id: "B", text: "Golgi apparatus", textHi: "गॉल्जी उपकरण (Golgi apparatus)" },
      { id: "C", text: "Ribosome", textHi: "राइबोसोम (Ribosome)" },
      { id: "D", text: "Lysosome", textHi: "लाइसोसोम (Lysosome)" }
    ],
    correctAnswer: "A",
    explanation: "Mitochondria produce cellular energy in the form of ATP molecules, hence called the powerhouse of the cell."
  },
  {
    questionText: "If the radius of a circle is 7 cm, what is its area? (Take π = 22/7)",
    questionTextHi: "यदि किसी वृत्त की त्रिज्या 7 सेमी है, तो उसका क्षेत्रफल क्या होगा? (π = 22/7 लें)",
    options: [
      { id: "A", text: "154 cm²", textHi: "154 सेमी²" },
      { id: "B", text: "44 cm²", textHi: "44 सेमी²" },
      { id: "C", text: "308 cm²", textHi: "308 सेमी²" },
      { id: "D", text: "77 cm²", textHi: "77 सेमी²" }
    ],
    correctAnswer: "A",
    explanation: "Area of circle = πr² = (22/7) × 7 × 7 = 154 cm²."
  },
  {
    questionText: "Which law of Newton defines Force qualitatively?",
    questionTextHi: "न्यूटन का कौन सा नियम बल की परिभाषा (गुणात्मक रूप से) देता है?",
    options: [
      { id: "A", text: "First Law of Motion", textHi: "गति का प्रथम नियम (जड़त्व का नियम)" },
      { id: "B", text: "Second Law of Motion", textHi: "गति का द्वितीय नियम" },
      { id: "C", text: "Third Law of Motion", textHi: "गति का तृतीय नियम" },
      { id: "D", text: "Law of Gravitation", textHi: "गुरुत्वाकर्षण का नियम" }
    ],
    correctAnswer: "A",
    explanation: "Newton's first law states that an object continues in its state of rest or uniform motion unless acted upon by an external unbalanced force, thereby defining force."
  },
  {
    questionText: "The chemical formula of water is:",
    questionTextHi: "जल का रासायनिक सूत्र क्या है?",
    options: [
      { id: "A", text: "H₂O", textHi: "H₂O" },
      { id: "B", text: "H₂O₂", textHi: "H₂O₂" },
      { id: "C", text: "HO", textHi: "HO" },
      { id: "D", text: "CO₂", textHi: "CO₂" }
    ],
    correctAnswer: "A",
    explanation: "Water is composed of two hydrogen atoms bonded to one oxygen atom: H₂O."
  }
];

const class10Questions = [
  {
    questionText: "What is the focal length of a spherical mirror whose radius of curvature is 32 cm?",
    questionTextHi: "एक गोलीय दर्पण की वक्रता त्रिज्या 32 सेमी है। इसकी फोकस दूरी क्या होगी?",
    options: [
      { id: "A", text: "16 cm", textHi: "16 सेमी" },
      { id: "B", text: "32 cm", textHi: "32 सेमी" },
      { id: "C", text: "64 cm", textHi: "64 सेमी" },
      { id: "D", text: "8 cm", textHi: "8 सेमी" }
    ],
    correctAnswer: "A",
    explanation: "Focal length f = R/2 = 32/2 = 16 cm."
  },
  {
    questionText: "Which acid is present in the sting of an ant?",
    questionTextHi: "चींटी के डंक में कौन सा अम्ल उपस्थित होता है?",
    options: [
      { id: "A", text: "Methanoic acid (Formic acid)", textHi: "मेथेनोइक अम्ल (फॉर्मिक अम्ल)" },
      { id: "B", text: "Citric acid", textHi: "साइट्रिक अम्ल" },
      { id: "C", text: "Tartaric acid", textHi: "टार्टरिक अम्ल" },
      { id: "D", text: "Acetic acid", textHi: "एसिटिक अम्ल" }
    ],
    correctAnswer: "A",
    explanation: "Ant stings contain methanoic acid (HCOOH), which causes burning pain."
  },
  {
    questionText: "If the roots of quadratic equation 2x² - 4x + k = 0 are real and equal, find k:",
    questionTextHi: "यदि द्विघात समीकरण 2x² - 4x + k = 0 के मूल वास्तविक और समान हों, तो k का मान ज्ञात कीजिए:",
    options: [
      { id: "A", text: "2", textHi: "2" },
      { id: "B", text: "4", textHi: "4" },
      { id: "C", text: "1", textHi: "1" },
      { id: "D", text: "8", textHi: "8" }
    ],
    correctAnswer: "A",
    explanation: "For equal roots, Discriminant D = b² - 4ac = 0. (-4)² - 4(2)(k) = 0 => 16 - 8k = 0 => k = 2."
  },
  {
    questionText: "In human digestive system, bile juice is secreted by:",
    questionTextHi: "मानव पाचन तंत्र में पित्त रस (Bile Juice) का स्राव किसके द्वारा होता है?",
    options: [
      { id: "A", text: "Liver", textHi: "यकृत (Liver)" },
      { id: "B", text: "Pancreas", textHi: "अग्न्याशय (Pancreas)" },
      { id: "C", text: "Stomach", textHi: "आमाशय (Stomach)" },
      { id: "D", text: "Small intestine", textHi: "छोटी आंत (Small intestine)" }
    ],
    correctAnswer: "A",
    explanation: "Bile juice is secreted by the liver and stored temporarily in the gallbladder."
  },
  {
    questionText: "What is the commercial unit of electrical energy?",
    questionTextHi: "विद्युत ऊर्जा का व्यापारिक मात्रक (Commercial unit) क्या है?",
    options: [
      { id: "A", text: "Kilowatt-hour (kWh)", textHi: "किलोवाट-घंटा (kWh / 1 Unit)" },
      { id: "B", text: "Joule", textHi: "जूल (Joule)" },
      { id: "C", text: "Watt", textHi: "वाट (Watt)" },
      { id: "D", text: "Volt", textHi: "वोल्ट (Volt)" }
    ],
    correctAnswer: "A",
    explanation: "1 commercial unit of electrical energy = 1 kWh = 3.6 × 10⁶ Joules."
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB Atlas.");

    // 1. Get Class 9 categories
    const class9Cats = await Category.find({
      $or: [
        { slug: 'class-9th' },
        { slug: /^class-9th-/ }
      ]
    }).lean();
    const class9CatIds = class9Cats.map(c => c._id);

    // 2. Get Class 10 categories
    const class10Cats = await Category.find({
      $or: [
        { slug: 'class-10th-matric' },
        { slug: /^class-10th-matric-/ }
      ]
    }).lean();
    const class10CatIds = class10Cats.map(c => c._id);

    let defaultSubject = await Subject.findOne({ name: /Science/i });
    if (!defaultSubject) defaultSubject = await Subject.findOne();

    // 3. Upsert Class 9 Exam
    const class9ExamSlug = 'class-9th-cbse-state-board-foundations';
    let class9Exam = await Exam.findOne({ slug: class9ExamSlug });
    if (!class9Exam) {
      class9Exam = await Exam.create({
        name: 'CBSE & State Board Class 9th Foundations',
        slug: class9ExamSlug,
        conductingBody: 'NCERT / CBSE / State Education Boards',
        description: 'Comprehensive Class 9th Foundation series covering NCERT Science, Mathematics & Social Science for CBSE, Bihar Board & UP Board students.',
        categoryIds: class9CatIds,
        eligibility: 'Class 9th Enrolled / 8th Pass',
        duration: 45,
        totalMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0,
        status: 'published'
      });
      console.log("Created Class 9 Exam:", class9Exam.name);
    } else {
      class9Exam.categoryIds = class9CatIds;
      class9Exam.eligibility = 'Class 9th Enrolled / 8th Pass';
      await class9Exam.save();
      console.log("Updated Class 9 Exam categoryIds & eligibility.");
    }

    // 4. Upsert Class 9 Mock Test
    const class9TestTitle = "Class 9th NCERT Science & Mathematics Foundation Mock #01";
    let class9Test = await Test.findOne({ title: class9TestTitle });
    if (!class9Test) {
      class9Test = await Test.create({
        title: class9TestTitle,
        description: "Official pattern Class 9th bilingual mock test with step-by-step NCERT solutions.",
        examId: class9Exam._id,
        categoryIds: class9CatIds,
        subjectId: defaultSubject?._id,
        topic: "Physics, Chemistry, Biology & Mathematics",
        type: "full_mock",
        difficulty: "medium",
        duration: 45,
        totalMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0,
        isFree: true,
        accessType: "free",
        status: "published",
        questionSnapshots: class9Questions
      });
      console.log("Created Class 9 Mock Test:", class9Test.title);
    } else {
      class9Test.categoryIds = class9CatIds;
      class9Test.examId = class9Exam._id;
      await class9Test.save();
      console.log("Updated Class 9 Mock Test.");
    }

    // 5. Upsert Class 10 Exam
    const class10ExamSlug = 'class-10th-matric-board-examination-2026';
    let class10Exam = await Exam.findOne({ slug: class10ExamSlug });
    if (!class10Exam) {
      class10Exam = await Exam.create({
        name: 'Class 10th Matric Board Examination 2026',
        slug: class10ExamSlug,
        conductingBody: 'BSEB / UPMSP / CBSE Board',
        description: 'Official Matriculation Class 10th Model Papers & Mock Tests aligned with Bihar Board, UP Board, and CBSE curriculum standards.',
        categoryIds: class10CatIds,
        eligibility: 'Class 10th Appearing / 9th Pass',
        duration: 60,
        totalMarks: 50,
        positiveMarks: 1,
        negativeMarks: 0,
        status: 'published'
      });
      console.log("Created Class 10 Exam:", class10Exam.name);
    } else {
      class10Exam.categoryIds = class10CatIds;
      class10Exam.eligibility = 'Class 10th Appearing / 9th Pass';
      await class10Exam.save();
      console.log("Updated Class 10 Exam categoryIds & eligibility.");
    }

    // 6. Upsert Class 10 Mock Test
    const class10TestTitle = "Class 10th Matric Board All-Subject Special Model Paper #01";
    let class10Test = await Test.findOne({ title: class10TestTitle });
    if (!class10Test) {
      class10Test = await Test.create({
        title: class10TestTitle,
        description: "Bilingual Matric Board examination simulation with detailed chapter solutions.",
        examId: class10Exam._id,
        categoryIds: class10CatIds,
        subjectId: defaultSubject?._id,
        topic: "Science, Mathematics & Social Science",
        type: "full_mock",
        difficulty: "medium",
        duration: 60,
        totalMarks: 50,
        positiveMarks: 1,
        negativeMarks: 0,
        isFree: true,
        accessType: "free",
        status: "published",
        questionSnapshots: class10Questions
      });
      console.log("Created Class 10 Mock Test:", class10Test.title);
    } else {
      class10Test.categoryIds = class10CatIds;
      class10Test.examId = class10Exam._id;
      await class10Test.save();
      console.log("Updated Class 10 Mock Test.");
    }

    // Clear caches
    await cacheEngine.del('exams');
    await cacheEngine.del('tests');
    await cacheEngine.del('categories');
    await cacheEngine.del('categories-tree');
    await cacheEngine.del('categories-roots');

    console.log("✅ Seed completed & caches invalidated successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
}

seed();
