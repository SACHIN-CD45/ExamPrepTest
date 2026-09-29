/**
 * Examlyn Rasa Conversational AI Doubt & Study Guidance Assistant Engine
 * 
 * Implements Rasa NLU architecture:
 * 1. Intent Classification with confidence scoring
 * 2. Entity Extraction (NER: exam, subject, topic, timeframe)
 * 3. Grounded Action Dispatcher connected to MongoDB (Exam, Test, Note, Question, MistakeVault, TestAttempt)
 * 4. Bilingual Hindi & English explanations with KaTeX mathematical typesetting
 */

import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Note } from '../models/Note.js';
import { MistakeVault } from '../models/MistakeVault.js';
import { TestAttempt } from '../models/TestAttempt.js';

// ── 1. RASA NLU INTENT CLASSIFICATION RULES & VOCABULARY ──
const INTENT_PATTERNS = [
  {
    intent: 'lookup_formula',
    keywords: [
      'formula', 'सूत्र', 'formule', 'equation', 'समीकरण', 'identity',
      'trigonometry formula', 'algebra formula', 'derivative', 'integration formula',
      'quadratic formula', 'kinetic energy', 'ohm law', 'newton equation', 'pythagoras'
    ]
  },
  {
    intent: 'syllabus_pattern',
    keywords: [
      'syllabus', 'पाठ्यक्रम', 'pattern', 'पैटर्न', 'marking scheme', 'negative mark',
      'total marks', 'duration', 'time', 'how many questions', 'negative marking',
      'cut off', 'cutoff', 'cut-off', 'कटऑफ', 'कट ऑफ', 'eligibility', 'योग्यता', 'age limit'
    ]
  },
  {
    intent: 'recommend_test',
    keywords: [
      'recommend test', 'which test', 'suggest test', 'mock test', 'mock', 'practice set',
      'test series', 'test doon', 'test du', 'practice drill', 'give test', 'start test',
      'test attempt', 'कौन सा टेस्ट', 'मॉक टेस्ट', 'टेस्ट सुझाव', 'प्रैक्टिस सेट'
    ]
  },
  {
    intent: 'analyze_mistakes',
    keywords: [
      'mistake', 'mistakes', 'analyze', 'analysis', 'weakness', 'weak', 'weak subject',
      'गलती', 'गलतियां', 'kamzori', 'improve score', 'accuracy', 'negative marks',
      'kahan galti hui', 'my performance', 'rank improve', 'score kaise badhaye', 'score improve'
    ]
  },
  {
    intent: 'study_schedule',
    keywords: [
      'study plan', 'timetable', 'schedule', 'routine', '30 days', '60 days', '15 days',
      'strategy', 'study strategy', 'रूटिन', 'टाइम टेबल', 'तैयारी की रणनीति', 'रणनीति',
      'kaise padhe', 'padhai schedule', 'revision plan', 'revision timetable'
    ]
  },
  {
    intent: 'greeting',
    keywords: [
      'hi', 'hello', 'hey', 'namaste', 'नमस्ते', 'pranam', 'good morning',
      'good evening', 'good afternoon', 'halo', 'sup'
    ]
  },
  {
    intent: 'help',
    keywords: [
      'help', 'madad', 'मदद', 'features', 'how to use', 'omr sheet', 'camera omr',
      'nougat', 'digitizer', 'cbt engine', 'pass', 'subscription', 'support'
    ]
  }
];

// Common Indian competitive exam aliases
const EXAM_ALIASES = [
  { name: 'SSC CGL', matches: ['ssc cgl', 'cgl', 'combined graduate'] },
  { name: 'SSC CHSL', matches: ['ssc chsl', 'chsl', '10+2'] },
  { name: 'SSC GD', matches: ['ssc gd', 'gd constable'] },
  { name: 'UPSC Civil Services', matches: ['upsc', 'ias', 'civil services', 'upsc prelims'] },
  { name: 'BSEB Class 10', matches: ['bseb 10', 'bseb matric', 'bihar board 10', '10th bseb', 'matric'] },
  { name: 'BSEB Class 12', matches: ['bseb 12', 'bseb inter', 'bihar board 12', '12th bseb', 'inter'] },
  { name: 'UP Board Class 10', matches: ['up board 10', 'upmsp 10'] },
  { name: 'UP Board Class 12', matches: ['up board 12', 'upmsp 12'] },
  { name: 'CBSE Class 10', matches: ['cbse 10', 'cbse class 10'] },
  { name: 'CBSE Class 12', matches: ['cbse 12', 'cbse class 12'] },
  { name: 'Railway RRB NTPC', matches: ['rrb ntpc', 'railway ntpc', 'ntpc'] },
  { name: 'Railway Group D', matches: ['group d', 'railway group d', 'rrb group d'] },
  { name: 'Bihar Police Constable', matches: ['bihar police', 'csbc', 'bihar constable'] },
  { name: 'BPSC', matches: ['bpsc', 'bihar psc', '70th bpsc'] },
  { name: 'CTET', matches: ['ctet', 'central teacher eligibility'] },
  { name: 'NEET', matches: ['neet', 'neet ug', 'medical'] },
  { name: 'JEE Main', matches: ['jee', 'jee main', 'iit jee'] }
];

const SUBJECT_ALIASES = [
  { name: 'Quantitative Aptitude', matches: ['math', 'maths', 'mathematics', 'quant', 'arithmetic', 'गणित', 'अंकगणित'] },
  { name: 'General Intelligence & Reasoning', matches: ['reasoning', 'logic', 'mental ability', 'तर्कशक्ति', 'रीजनिंग'] },
  { name: 'General Awareness & Science', matches: ['gk', 'gs', 'general awareness', 'science', 'सामान्य ज्ञान', 'विज्ञान', 'current affairs'] },
  { name: 'English Language', matches: ['english', 'comprehension', 'vocabulary', 'grammar', 'अंग्रेजी'] },
  { name: 'General Hindi', matches: ['hindi', 'हिन्दी', 'हिंदी', 'व्याकरण'] },
  { name: 'Physics', matches: ['physics', 'भौतिक', 'भौतिकी'] },
  { name: 'Chemistry', matches: ['chemistry', 'रसायन', 'रसायन विज्ञान'] },
  { name: 'Biology', matches: ['biology', 'जीव विज्ञान'] },
  { name: 'History', matches: ['history', 'इतिहास'] },
  { name: 'Polity & Constitution', matches: ['polity', 'constitution', 'संविधान', 'राजव्यवस्था'] },
  { name: 'Geography', matches: ['geography', 'भूगोल'] }
];

// ── 2. NLU PIPELINE: INTENT & ENTITY EXTRACTION ──
export function classifyIntentAndEntities(messageText) {
  const text = (messageText || '').toLowerCase().trim();

  // Extract Entities
  const entities = {
    exam: '',
    subject: '',
    topic: '',
    timeframe: ''
  };

  // Exam Entity
  for (const item of EXAM_ALIASES) {
    if (item.matches.some(m => text.includes(m))) {
      entities.exam = item.name;
      break;
    }
  }

  // Subject Entity
  for (const item of SUBJECT_ALIASES) {
    if (item.matches.some(m => text.includes(m))) {
      entities.subject = item.name;
      break;
    }
  }

  // Timeframe Entity
  const tfMatch = text.match(/(\d+)\s*(days?|दिन|weeks?|सप्ताह|months?|महीने|hours?|घंटे)/i);
  if (tfMatch) {
    entities.timeframe = `${tfMatch[1]} ${tfMatch[2]}`;
  }

  // Topic Entity detection (common high-frequency topics)
  const commonTopics = [
    'trigonometry', 'algebra', 'quadratic equation', 'percentage', 'profit and loss',
    'ratio', 'speed time distance', 'si and ci', 'geometry', 'mensuration', 'number system',
    'newton law', 'thermodynamics', 'optics', 'kinematics', 'electrostatics',
    'periodic table', 'chemical bonding', 'organic chemistry', 'acids and bases',
    'fundamental rights', 'preamble', 'parliament', 'directive principles',
    'mughal empire', 'indus valley', '1857 revolt', 'freedom struggle',
    'blood relations', 'syllogism', 'seating arrangement', 'coding decoding', 'series'
  ];
  for (const t of commonTopics) {
    if (text.includes(t)) {
      entities.topic = t;
      break;
    }
  }

  // Intent Classification Scoring
  let bestIntent = 'ask_doubt'; // default intent for student academic queries
  let highestScore = 0;

  for (const item of INTENT_PATTERNS) {
    let score = 0;
    for (const kw of item.keywords) {
      if (text.includes(kw)) {
        score += kw.length; // weight longer specific phrases higher
      }
    }
    if (score > highestScore) {
      highestScore = score;
      bestIntent = item.intent;
    }
  }

  return {
    intent: bestIntent,
    confidence: highestScore > 0 ? Math.min(0.98, 0.65 + (highestScore * 0.05)) : 0.60,
    entities
  };
}

// ── 3. GROUNDED ACTION DISPATCHERS ──

/**
 * Formula Lookup Action
 */
function handleFormulaLookup(query, entities) {
  const q = query.toLowerCase();
  let reply = '';
  const actionCards = [];

  if (q.includes('quadrat') || q.includes('द्विघात')) {
    reply = `### 📐 Quadratic Equation & Roots Formula (द्विघात समीकरण)

मानक रूप: $ax^2 + bx + c = 0$ (जहाँ $a \\neq 0$)

1. **श्रीधराचार्य सूत्र (Quadratic Formula):**
   $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

2. **विविक्तकर (Discriminant $D$):**
   $$D = b^2 - 4ac$$
   * यदि $D > 0$: दो भिन्न वास्तविक मूल (Real & Distinct Roots)
   * यदि $D = 0$: दो समान वास्तविक मूल (Real & Equal Roots, $x = -\\frac{b}{2a}$)
   * यदि $D < 0$: कोई वास्तविक मूल नहीं (Complex/Imaginary Roots)

3. **मूलों का योग एवं गुणनफल (Relations):**
   $$\\alpha + \\beta = -\\frac{b}{a}, \\quad \\alpha \\cdot \\beta = \\frac{c}{a}$$`;
  } else if (q.includes('trig') || q.includes('त्रिकोणमिति')) {
    reply = `### 📐 Core Trigonometric Identities (त्रिकोणमिति सूत्र)

1. **Pythagorean Identities:**
   $$\\sin^2\\theta + \\cos^2\\theta = 1$$
   $$1 + \\tan^2\\theta = \\sec^2\\theta \\implies \\sec^2\\theta - \\tan^2\\theta = 1$$
   $$1 + \\cot^2\\theta = \\csc^2\\theta \\implies \\csc^2\\theta - \\cot^2\\theta = 1$$

2. **Double Angle Formulas (द्विगुण कोण):**
   $$\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$$
   $$\\cos(2\\theta) = \\cos^2\\theta - \\sin^2\\theta = 2\\cos^2\\theta - 1 = 1 - 2\\sin^2\\theta$$
   $$\\tan(2\\theta) = \\frac{2\\tan\\theta}{1 - \\tan^2\\theta}$$

3. **Specific Angle Values:**
   * $\\sin(30^\\circ) = \\frac{1}{2}, \\quad \\cos(30^\\circ) = \\frac{\\sqrt{3}}{2}, \\quad \\tan(30^\\circ) = \\frac{1}{\\sqrt{3}}$
   * $\\sin(45^\\circ) = \\frac{1}{\\sqrt{2}}, \\quad \\cos(45^\\circ) = \\frac{1}{\\sqrt{2}}, \\quad \\tan(45^\\circ) = 1$
   * $\\sin(60^\\circ) = \\frac{\\sqrt{3}}{2}, \\quad \\cos(60^\\circ) = \\frac{1}{2}, \\quad \\tan(60^\\circ) = \\sqrt{3}$`;
  } else if (q.includes('kinetic') || q.includes('गतिज') || q.includes('energy') || q.includes('ऊर्जा')) {
    reply = `### ⚡ Work, Power & Energy Formulas (कार्य, शक्ति एवं ऊर्जा)

1. **Kinetic Energy (गतिज ऊर्जा):**
   $$E_k = \\frac{1}{2}mv^2 = \\frac{p^2}{2m}$$
   *(जहाँ $p = mv$ संवेग / linear momentum है)*

2. **Gravitational Potential Energy (स्थितिज ऊर्जा):**
   $$E_p = mgh$$

3. **Work-Energy Theorem (कार्य-ऊर्जा प्रमेय):**
   $$W_{\\text{net}} = \\Delta E_k = \\frac{1}{2}m(v^2 - u^2)$$

4. **Power (शक्ति):**
   $$P = \\frac{W}{t} = \\vec{F} \\cdot \\vec{v} \\quad (1\\text{ HP} = 746\\text{ Watts})$$`;
  } else {
    reply = `### 📚 Standard Exam Mathematics & Science Formulas

1. **Algebra (बीजगणित):**
   $$(a + b)^2 = a^2 + 2ab + b^2, \\quad (a - b)^2 = a^2 - 2ab + b^2$$
   $$a^2 - b^2 = (a - b)(a + b)$$
   $$a^3 + b^3 = (a + b)(a^2 - ab + b^2)$$

2. **Speed, Time & Distance:**
   $$\\text{Speed} = \\frac{\\text{Distance}}{\\text{Time}}, \\quad 1\\text{ km/h} = \\frac{5}{18}\\text{ m/s}$$
   $$\\text{Average Speed (equal distance)} = \\frac{2xy}{x + y}$$

3. **Compound Interest (चक्रवृद्धि ब्याज):**
   $$A = P\\left(1 + \\frac{R}{100}\\right)^T, \\quad CI = A - P$$
   $$CI - SI \\text{ for 2 years} = P\\left(\\frac{R}{100}\\right)^2$$`;
  }

  actionCards.push({
    title: 'Explore Complete Formula Sheet Capsule',
    subtitle: 'Revise 250+ High-Frequency Exam Formulas with Derivations',
    actionText: 'Open Formula Capsule',
    link: '/user/notes'
  });

  return {
    reply,
    actionCards,
    suggestedQuickReplies: [
      'Quadratic Formula Sheet',
      'Trigonometry Identities',
      'Speed Distance & Trains Formulas',
      'Take 10-Min Math Drill'
    ]
  };
}

/**
 * Syllabus & Exam Pattern Action
 */
async function handleSyllabusPattern(entities, studentGoal) {
  const targetName = entities.exam || studentGoal?.examName || 'SSC CGL';

  // Find in MongoDB
  const examDoc = await Exam.findOne({
    $or: [
      { name: new RegExp(targetName.split(' ')[0], 'i') },
      { slug: new RegExp(targetName.split(' ')[0], 'i') }
    ]
  }).lean();

  let reply = '';
  const actionCards = [];

  if (examDoc) {
    const sectionsText = (examDoc.sections || []).map((s, idx) => 
      `${idx + 1}. **${s.name}**: ${s.questionsCount || 25} Questions (${s.marks || 50} Marks)`
    ).join('\n');

    reply = `### 📋 Official Pattern & Syllabus: ${examDoc.name}

* **Conducting Body:** ${examDoc.conductingBody || 'National Testing Agency / Commission'}
* **Total Time Duration:** ${examDoc.duration} Minutes
* **Total Questions:** ${examDoc.totalQuestions || 100} Questions
* **Maximum Marks:** ${examDoc.totalMarks || 200} Marks
* **Marking Scheme:** +${examDoc.positiveMarks || 2} marks for correct | -${examDoc.negativeMarks || 0.50} negative marking for wrong

**Exam Section Breakdown:**
${sectionsText || '1. General Intelligence & Reasoning (25 Qs)\n2. General Awareness (25 Qs)\n3. Quantitative Aptitude (25 Qs)\n4. English Comprehension (25 Qs)'}

> [!TIP]
> Negative marking se bachne ke liye unhi questions ko attempt karein jisme aap at least 50% sure hon. Time allocation per section 12-15 minutes se zyada na rakhein!`;

    actionCards.push({
      title: `View Detailed ${examDoc.name} Syllabus Breakdown`,
      subtitle: 'Topic-wise weightage and previous year distribution',
      actionText: 'View Full Syllabus',
      link: `/user/syllabus`
    });

    actionCards.push({
      title: `Attempt Latest ${examDoc.name} Mock Test`,
      subtitle: `${examDoc.duration} mins • ${examDoc.totalMarks} marks official CBT pattern`,
      actionText: 'Start Mock Test',
      link: `/user/tests`
    });
  } else {
    reply = `### 📋 Standard Government & Board Examination Pattern (2025–26)

* **Mode:** Computer Based Test (Online CBT) / Offline OMR Sheet
* **Duration:** 60 to 120 Minutes
* **Negative Marking:** Typically 0.25 to 0.50 marks per incorrect answer
* **Bilingual Support:** All questions available in Hindi & English

**Four Core Pillar Sections:**
1. **Quantitative Aptitude (गणित):** Arithmetic, Algebra, Geometry, Data Interpretation.
2. **General Intelligence & Reasoning (तर्कशक्ति):** Analogies, Series, Blood Relations, Syllogisms.
3. **General Studies & Current Affairs (सामान्य ज्ञान):** Constitution, History, Geography, Science.
4. **Language (English / Hindi):** Grammar, Comprehension, Cloze Test, Antonyms/Synonyms.`;
  }

  return {
    reply,
    actionCards,
    suggestedQuickReplies: [
      `Attempt ${targetName} Full Mock`,
      'Expected Cutoff & Category Targets',
      'Daily 30-Day Preparation Strategy',
      'Practice Weak Topics Drill'
    ]
  };
}

/**
 * Test Recommendation Action
 */
async function handleTestRecommendation(entities, studentGoal) {
  const filter = {};
  if (entities.exam) {
    const examDoc = await Exam.findOne({ name: new RegExp(entities.exam.split(' ')[0], 'i') }).select('_id').lean();
    if (examDoc) filter.examId = examDoc._id;
  }

  const tests = await Test.find(filter)
    .select('_id title duration totalMarks totalQuestions positiveMarks negativeMarks difficulty type')
    .limit(3)
    .lean();

  let reply = '';
  const actionCards = [];

  if (tests.length > 0) {
    reply = `### 🎯 Recommended Mock Tests for Your Target Goal

Aapke exam prep level aur time management ke anusaar ye tests sabse effective rahenge:`;

    tests.forEach((t) => {
      reply += `\n* **${t.title}** (${t.duration} mins • ${t.totalQuestions} Qs • ${t.difficulty.toUpperCase()} difficulty)`;
      actionCards.push({
        title: t.title,
        subtitle: `${t.duration} Mins • ${t.totalMarks} Marks • Official Interface`,
        actionText: 'Attempt Test Now',
        link: `/user/tests/${t._id}/instructions`
      });
    });

    reply += `\n\n> [!NOTE]\n> Test submit karte hi aapko All India Rank, Percentile, Question-by-Question KaTeX solutions aur Mistake Analysis milega.`;
  } else {
    reply = `### 🎯 Practice Recommendations

Aap abhi **Daily Quiz Series** ya **Topic-Wise Drills** se shuruat kar sakte hain jisse speed aur accuracy build hoti hai.`;

    actionCards.push({
      title: 'Explore All India Mock Test Series',
      subtitle: 'Timed simulations with real CBT interface',
      actionText: 'Open Mock Tests',
      link: '/user/tests'
    });
  }

  return {
    reply,
    actionCards,
    suggestedQuickReplies: [
      'Take 15-Min Quick Speed Test',
      'Show My Weak Areas',
      'How to Improve Accuracy?',
      'Download Printable OMR Sheet'
    ]
  };
}

/**
 * Mistake & Weakness Analysis Action
 */
async function handleMistakeAnalysis(userId, studentGoal) {
  let mistakeCount = 0;
  let mistakes = [];

  if (userId) {
    mistakes = await MistakeVault.find({ userId, isMastered: false })
      .select('subjectName topic questionText difficulty reviewCount')
      .limit(5)
      .lean();
    mistakeCount = await MistakeVault.countDocuments({ userId, isMastered: false });
  }

  let reply = '';
  const actionCards = [];

  if (mistakeCount > 0) {
    // Subject distribution
    const subjectMap = {};
    mistakes.forEach(m => {
      const s = m.subjectName || 'General';
      subjectMap[s] = (subjectMap[s] || 0) + 1;
    });

    const topWeakSubjects = Object.keys(subjectMap).join(', ');

    reply = `### 🔍 Aapke Mistake Notebook ki Deep Analysis

Aapke vault me **${mistakeCount} un-mastered mistakes** hain jo tests me galat attempt hui theen.

* **High Risk Weak Areas:** ${topWeakSubjects || 'Quantitative Aptitude, General Science'}
* **Recommended Immediate Action:** Naye mock test dene se pehle in galatiyon ko re-attempt karein taaki negative marking avoid ho sake.

> [!IMPORTANT]
> Toppers ki 70% rank improvement pichle tests ki silly mistakes ko repeat na karne se aati hai!`;

    actionCards.push({
      title: `Review ${mistakeCount} Unresolved Mistakes`,
      subtitle: 'Solve wrong questions again with formula derivations',
      actionText: 'Open Mistake Notebook',
      link: '/user/mistakes'
    });
  } else {
    reply = `### 💡 Mistake Management & Score Booster Guide

Jab aap tests dete hain, har incorrect question automatically aapke **Mistake Notebook** me save ho jata hai:

1. **Avoid Guesswork:** Jin questions me negative marking ka khatra ho, unhe skip karne ki habit dalein.
2. **Formula Derivation Review:** Test ke baad har wrong attempt ka detailed solution padhein.
3. **Re-Test Mastery:** Mistake vault me "Mark as Mastered" tabhi karein jab aap bina solution dekhe dubara 100% sahi solve kar lein.`;

    actionCards.push({
      title: 'Open Mistake Notebook',
      subtitle: 'Track and eliminate recurring negative mark questions',
      actionText: 'View Mistakes',
      link: '/user/mistakes'
    });
  }

  return {
    reply,
    actionCards,
    suggestedQuickReplies: [
      'Take Re-Test on Mistakes',
      'Negative Marking Control Strategy',
      'Formula Sheet for Revision',
      'Recommended Mock Test'
    ]
  };
}

/**
 * Study Schedule & Roadmap Action
 */
function handleStudySchedule(entities, studentGoal) {
  const exam = entities.exam || studentGoal?.examName || 'Competitive Exam';
  const timeframe = entities.timeframe || '30 Days';

  const reply = `### 📅 Smart 3-Phase Study Plan for ${exam} (${timeframe})

**Phase 1: Foundation & Core Concepts (Days 1 to 12)**
* **Morning (2 Hours):** Quantitative Aptitude (Algebra, Percentage, Ratios, Speed & Time).
* **Afternoon (1.5 Hours):** Reasoning Drills (Syllogisms, Blood Relations, Seating Puzzles).
* **Evening (2 Hours):** General Awareness (Constitution, Modern History, Current Affairs).
* **Night (45 Mins):** Formula Sheet & Flashcards revision.

**Phase 2: Sectional Speed Building (Days 13 to 22)**
* Solve **2 Sectional Speed Tests** every single day (1 Quant + 1 Reasoning).
* Target speed: $\\le 45$ seconds per question in Reasoning, $\\le 60$ seconds in Quant.
* Add every incorrect question to your Mistake Notebook immediately.

**Phase 3: Real CBT Simulation & Peak Performance (Days 23 to 30)**
* Give **1 Full-Length Mock Test** daily at the exact exam time slot (e.g. 10:00 AM - 11:00 AM).
* Spend at least 60 minutes analyzing the solutions, cutoffs, and percentile.
* Revise high-weightage formulas and short notes.`;

  const actionCards = [
    {
      title: 'Start Today\'s Daily Quiz Drill',
      subtitle: '15 Mins • 20 High-yield questions',
      actionText: 'Start Daily Drill',
      link: '/user/tests'
    },
    {
      title: 'Browse High-Yield Revision Notes',
      subtitle: 'Crisp bullet capsules and chapter summaries',
      actionText: 'Read Notes',
      link: '/user/notes'
    }
  ];

  return {
    reply,
    actionCards,
    suggestedQuickReplies: [
      'Show High-Weightage Topics',
      'Recommended Mock Test',
      'My Weak Areas',
      'Formulas Sheet'
    ]
  };
}

/**
 * General Doubt Resolution Action (Pedagogical Math & Concept Breakdown)
 */
function handleConceptDoubt(message, entities) {
  const clean = message.trim();

  const reply = `### 💡 Examlyn AI Academic Study Assistant

Aapke prashn: **"${clean}"** ka vishleshan:

1. **Fundamental Principle (मुख्य अवधारणा):**
   Competitive exams me is tarah ke sawal concept aur formula application par aadharit hote hain. 
   Calculation ko simplify karne ke liye standard identities aur elimination technique ka upyog karein.

2. **Exam Solving Strategy:**
   * Step 1: Di gayi values ko identify karein ($P, V, T$ ya $x, y$ variables).
   * Step 2: Directly standard formula apply karein.
   * Step 3: Options par dhyan dein — aksar unit digit ya approximation method se calculation ka samay 50% bachaaya ja sakta hai.

> [!TIP]
> Agar kisi specific test question me doubt hai, to aap seedhe question ke neeche diye gaye **"Ask AI Doubt Assistant"** button par click kar sakte hain, jahan step-by-step mathematical derivation aur common trap options ka poora analysis milega!`;

  return {
    reply,
    actionCards: [
      {
        title: 'Practice Topic Questions',
        subtitle: 'Solve 10 practice questions on this topic',
        actionText: 'Practice Now',
        link: '/user/tests'
      }
    ],
    suggestedQuickReplies: [
      'Show Related Formulas',
      'Recommended Test for This Topic',
      'Create 30-Day Plan',
      'Check Exam Syllabus'
    ]
  };
}

// ── 4. MAIN ASSISTANT CONVERSATION ORCHESTRATOR ──
export async function processAssistantMessage({
  message,
  conversationHistory = [],
  studentContext = {}
}) {
  const { userId, targetExamId, targetGoal } = studentContext;

  // 1. Run Rasa NLU Intent & Entity Pipeline
  const { intent, confidence, entities } = classifyIntentAndEntities(message);

  let responseData;

  // 2. Dispatch Grounded Action
  switch (intent) {
    case 'lookup_formula':
      responseData = handleFormulaLookup(message, entities);
      break;

    case 'syllabus_pattern':
      responseData = await handleSyllabusPattern(entities, targetGoal);
      break;

    case 'recommend_test':
      responseData = await handleTestRecommendation(entities, targetGoal);
      break;

    case 'analyze_mistakes':
      responseData = await handleMistakeAnalysis(userId, targetGoal);
      break;

    case 'study_schedule':
      responseData = handleStudySchedule(entities, targetGoal);
      break;

    case 'greeting':
      responseData = {
        reply: `Namaste! 🙏 Main aapka **Examlyn AI Study & Doubt Copilot** hoon.

Main aapki taiyari me in cheezon me madad kar sakta hoon:
* 📐 **Maths/Science Formulas & Derivations** (KaTeX Math support)
* 📋 **Exam Syllabus, Pattern & Cutoff Trends**
* 🎯 **Smart Test Recommendations & Daily Drills**
* 🔍 **Mistake Analysis & Weakness Identification**
* 📅 **Personalized 30-Day Revision Timetables**

Aap kisse shuru karna chahenge?`,
        actionCards: [
          {
            title: 'Start Recommended Mock Test',
            subtitle: 'Evaluate your current preparation level',
            actionText: 'Take Test',
            link: '/user/tests'
          },
          {
            title: 'Explore Revision Notes & Formulas',
            subtitle: 'Curated PDF capsules and summaries',
            actionText: 'Open Notes',
            link: '/user/notes'
          }
        ],
        suggestedQuickReplies: [
          'Show My Weak Areas',
          'Syllabus & Exam Pattern',
          'Important Formulas Sheet',
          'Create 30-Day Schedule'
        ]
      };
      break;

    case 'help':
      responseData = {
        reply: `### 🛠️ Examlyn Platform Features & Student Help

* 💻 **Online CBT Engine:** Computer-based test environment matching real SSC/NTA interface with virtual keypad, language switch (EN/HI), question palette, and timers.
* 📷 **Optical Vision OMR Portal:** Print physical A4 OMR sheets, fill with pen, and scan via phone camera or photo for instant computer vision scoring.
* 📄 **Nougat / OCR Paper Digitizer:** Convert any question paper PDF or scanned photo into a live interactive digital test.
* 📓 **Smart Mistake Notebook:** Automatically saves all your incorrect test questions so you can master them without repeating errors.
* 🎓 **All India Merit Leaderboard:** Real-time percentile, accuracy, and All India Rank tracking.`,
        actionCards: [
          {
            title: 'Explore OMR Scanner Portal',
            subtitle: 'Real OpenCV computer vision evaluation',
            actionText: 'Open OMR Portal',
            link: '/user/omr-portal'
          },
          {
            title: 'Digitize Any Question Paper',
            subtitle: 'Upload PDF and attempt immediately',
            actionText: 'Open Digitizer',
            link: '/user/sample-papers'
          }
        ],
        suggestedQuickReplies: [
          'How does OMR Vision work?',
          'What is Nougat Paper Digitizer?',
          'Recommended Mock Test',
          'Formulas Sheet'
        ]
      };
      break;

    case 'ask_doubt':
    default:
      responseData = handleConceptDoubt(message, entities);
      break;
  }

  return {
    success: true,
    intent,
    confidence,
    entities,
    reply: responseData.reply,
    actionCards: responseData.actionCards || [],
    suggestedQuickReplies: responseData.suggestedQuickReplies || []
  };
}

/**
 * Deep Question Explanation Action
 */
export async function explainQuestionDetailed({
  questionId = null,
  questionText = '',
  questionTextHi = '',
  options = [],
  correctAnswer = 'A',
  explanation = '',
  userSelectedAnswer = ''
}) {
  let qText = questionText;
  let qTextHi = questionTextHi;
  let opts = options;
  let correct = correctAnswer;
  let exp = explanation;

  // If questionId provided, fetch fresh from DB
  if (questionId) {
    const qDoc = await Question.findById(questionId).lean();
    if (qDoc) {
      qText = qDoc.questionText;
      qTextHi = qDoc.questionTextHi;
      opts = qDoc.options || [];
      correct = qDoc.correctAnswer;
      exp = qDoc.explanation;
    }
  }

  const correctOptionObj = (opts || []).find(o => String(o.id).toUpperCase() === String(correct).toUpperCase());
  const userOptionObj = userSelectedAnswer ? (opts || []).find(o => String(o.id).toUpperCase() === String(userSelectedAnswer).toUpperCase()) : null;

  const reply = `### 🧠 Detailed AI Question Conceptual Breakdown

**Question:**
> ${qText}
${qTextHi ? `> *${qTextHi}*` : ''}

---

* **✅ Correct Option:** **(${correct})** ${correctOptionObj ? correctOptionObj.text : ''}
${userSelectedAnswer && userSelectedAnswer !== correct ? `* **❌ Your Selection:** **(${userSelectedAnswer})** ${userOptionObj ? userOptionObj.text : ''} *(Incorrect)*` : ''}

**Step-by-Step Solution & Mathematical Derivation:**
${exp || 'The question tests fundamental syllabus application. Review the core identity to arrive at the answer.'}

---

**Common Traps & Distractor Analysis:**
* Other options often represent common arithmetic calculation slips (e.g. sign errors, omitting negative signs, or forgetting to multiply by the coefficient).
* Always verify boundary conditions and units before locking your choice!`;

  return {
    success: true,
    reply,
    suggestedQuickReplies: [
      'Give me similar practice question',
      'Explain related formula',
      'Add this to Mistake Notebook',
      'Next Question Explanation'
    ]
  };
}
