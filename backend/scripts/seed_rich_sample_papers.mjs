import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { cacheEngine } from '../utils/cache.js';

async function seedRichBoardSamplePapers() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas...');

  // Locate exams
  let bseb10 = await Exam.findOne({ slug: { $in: ['bseb-10th-board', 'bseb-10th-matric'] } });
  let cbse10 = await Exam.findOne({ slug: 'cbse-class-10-board' });
  let up10 = await Exam.findOne({ slug: 'up-board-class-10-high-school' });
  let bseb12 = await Exam.findOne({ slug: 'bihar-board-class-12-inter' });

  // Locate subjects
  let sciSub = await Subject.findOne({ slug: { $in: ['science-class-10', 'science-vigyan'] } });
  let mathSub = await Subject.findOne({ slug: { $in: ['mathematics-class-10', 'mathematics-ganit'] } });

  console.log('Exams located:', {
    bseb10: bseb10?.name,
    cbse10: cbse10?.name,
    up10: up10?.name,
    sciSub: sciSub?.name,
    mathSub: mathSub?.name
  });

  // -------------------------------------------------------------
  // 1. BSEB CLASS 10TH SCIENCE ANNUAL MODEL PAPER 2026
  // -------------------------------------------------------------
  console.log('Creating BSEB Class 10th Science Model Paper questions...');
  
  // Section A questions (Objective MCQs)
  const bsebSecAQuestions = [
    {
      questionText: 'Which mirror is used by dentists to inspect teeth of patients?',
      questionTextHi: 'दंत विशेषज्ञ मरीजों के दांतों का बड़ा प्रतिबिंब देखने के लिए किस दर्पण का उपयोग करते हैं?',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: 'Convex mirror', textHi: 'उत्तल दर्पण' },
        { id: 'B', text: 'Concave mirror', textHi: 'अवतल दर्पण' },
        { id: 'C', text: 'Plane mirror', textHi: 'समतल दर्पण' },
        { id: 'D', text: 'None of these', textHi: 'इनमें से कोई नहीं' }
      ],
      correctAnswer: 'B',
      explanation: 'Concave mirrors produce an enlarged, erect, and virtual image of teeth when kept close within the focal length.',
      explanationHi: 'अवतल दर्पण जब वस्तु फोकस और ध्रुव के बीच होती है तो उसका बड़ा, सीधा और आभासी प्रतिबिंब बनाता है जिससे दांतों का निरीक्षण आसानी से होता है।'
    },
    {
      questionText: 'What is the chemical formula of Plaster of Paris (POP)?',
      questionTextHi: 'प्लास्टर ऑफ पेरिस का रासायनिक सूत्र क्या है?',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: 'CaSO4 · 2H2O', textHi: 'CaSO4 · 2H2O (जिप्सम)' },
        { id: 'B', text: 'CaSO4 · 1/2H2O', textHi: 'CaSO4 · 1/2H2O' },
        { id: 'C', text: 'Na2CO3 · 10H2O', textHi: 'Na2CO3 · 10H2O' },
        { id: 'D', text: 'CaOCl2', textHi: 'CaOCl2 (विरंजक चूर्ण)' }
      ],
      correctAnswer: 'B',
      explanation: 'Plaster of Paris is calcium sulfate hemihydrate: CaSO4 · 0.5H2O.',
      explanationHi: 'प्लास्टर ऑफ पेरिस कैल्शियम सल्फेट हेमीहाइड्रेट (CaSO4 · 1/2H2O) होता है, जो जिप्सम को 373 K पर गर्म करने से बनता है।'
    },
    {
      questionText: 'Which endocrine hormone regulates sugar (glucose) levels in human blood?',
      questionTextHi: 'मानव रक्त में शर्करा (ग्लूकोज) के स्तर का नियंत्रण कौन सा हार्मोन करता है?',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: 'Insulin', textHi: 'इंसुलिन (Insulin)' },
        { id: 'B', text: 'Thyroxine', textHi: 'थायरोक्सिन' },
        { id: 'C', text: 'Estrogen', textHi: 'एस्ट्रोजन' },
        { id: 'D', text: 'Growth Hormone', textHi: 'वृद्धि हार्मोन' }
      ],
      correctAnswer: 'A',
      explanation: 'Insulin secreted by the beta cells of islets of Langerhans in the pancreas lowers blood glucose.',
      explanationHi: 'अग्न्याशय (Pancreas) की लैंगरहेंस की द्वीपिकाओं से स्रावित इंसुलिन हार्मोन रक्त में शर्करा की मात्रा को नियंत्रित करता है।'
    },
    {
      questionText: 'What is the SI unit of electric potential difference (विभवांतर)?',
      questionTextHi: 'विद्युत विभवांतर का SI मात्रक क्या होता है?',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: 'Volt (V)', textHi: 'वोल्ट (V)' },
        { id: 'B', text: 'Ampere (A)', textHi: 'एम्पीयर (A)' },
        { id: 'C', text: 'Ohm (Ω)', textHi: 'ओम (Ω)' },
        { id: 'D', text: 'Coulomb (C)', textHi: 'कूलॉम (C)' }
      ],
      correctAnswer: 'A',
      explanation: '1 Volt = 1 Joule / 1 Coulomb. It is measured with a Voltmeter.',
      explanationHi: 'विभवांतर का SI मात्रक वोल्ट (Volt) है। इसे वोल्टमीटर द्वारा समानांतर क्रम में जोड़ा जाता है।'
    }
  ];

  // Section B questions (Subjective Short Answer - 2 Marks)
  const bsebSecBQuestions = [
    {
      questionText: 'Write any two differences between Aerobic Respiration and Anaerobic Respiration.',
      questionTextHi: 'वायवीय (ऑक्सी) श्वसन तथा अवायवीय (अनॉक्सी) श्वसन में कोई दो प्रमुख अंतर लिखिए।',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Subjective Response (See Step-by-Step Marking Scheme)',
      explanation: `Step-by-Step Marking Scheme (2 Marks Total):
1. Point 1 (Oxygen requirement): Aerobic respiration occurs in presence of O2 in mitochondria; Anaerobic occurs in absence of O2 in cytoplasm. [1 Mark]
2. Point 2 (End products & Energy): Aerobic yields CO2 + H2O and 38 ATP; Anaerobic yields Lactic Acid or Ethanol + CO2 and only 2 ATP. [1 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 2 अंक):
1. अंतर 1 (ऑक्सीजन की उपस्थिति): वायवीय श्वसन ऑक्सीजन की उपस्थिति में माइटोकॉन्ड्रिया में होता है; जबकि अवायवीय श्वसन ऑक्सीजन की अनुपस्थिति में कोशिकाद्रव्य में होता है। [1 अंक]
2. अंतर 2 (ऊर्जा व अंतिम उत्पाद): वायवीय श्वसन में 36/38 ATP ऊर्जा तथा CO2+जल बनता है; अवायवीय श्वसन में केवल 2 ATP ऊर्जा और लैक्टिक अम्ल अथवा एथेनॉल बनता है। [1 अंक]`
    },
    {
      questionText: 'State Ohm\'s Law and write its mathematical formula with SI units.',
      questionTextHi: 'ओम का नियम (Ohm\'s Law) क्या है? इसका गणितीय सूत्र एवं प्रयुक्त राशियों के SI मात्रक लिखिए।',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Subjective Response (V = I * R)',
      explanation: `Step-by-Step Marking Scheme (2 Marks):
1. Statement: At constant temperature, the electric current (I) flowing through a metallic conductor is directly proportional to the potential difference (V) across its ends (V ∝ I). [1 Mark]
2. Formula: V = I * R, where R is electrical resistance measured in Ohms (Ω). [1 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 2 अंक):
1. नियम: नियत ताप पर किसी चालक तार से प्रवाहित होने वाली विद्युत धारा (I), उसके दोनों सिरों के बीच उत्पन्न विभवांतर (V) के समानुपाती होती है (V ∝ I)। [1 अंक]
2. सूत्र: V = I × R, जहाँ R चालक का प्रतिरोध है जिसका मात्रक ओम (Ω) है। [1 अंक]`
    },
    {
      questionText: 'Why does distilled water not conduct electricity, whereas rain water does?',
      questionTextHi: 'आसुत जल (Distilled Water) विद्युत का चालन क्यों नहीं करता, जबकि वर्षा का जल करता है?',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Subjective Response (Absence of free ions in distilled water vs presence of dissolved acidic gases in rain water)',
      explanation: `Step-by-Step Marking Scheme (2 Marks):
1. Distilled water is pure and contains negligible free hydrogen (H+) or hydroxyl (OH-) ions required for charge conduction. [1 Mark]
2. Rain water absorbs atmospheric gases like CO2 and SO2 to form carbonic and sulfurous acids that dissociate into free ions to conduct electricity. [1 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 2 अंक):
1. आसुत जल शुद्ध होता है जिसमें विद्युत का चालन करने वाले कोई मुक्त आयन उपस्थित नहीं होते हैं। [1 अंक]
2. वर्षा के जल में वायुमंडल की CO2 व SO2 जैसी गैसें घुलकर अल्प अम्ल बनाती हैं जो H+ आयन उत्पन्न करती हैं, फलस्वरूप विद्युत का चालन होता है। [1 अंक]`
    }
  ];

  // Section C questions (Subjective Long Answer - 5 Marks)
  const bsebSecCQuestions = [
    {
      questionText: 'Explain the working of Human Nephron (वृक्काणु) in urine formation with the help of a neat labeled diagram. Mention the role of Bowman\'s capsule and Glomerulus.',
      questionTextHi: 'मानव वृक्क की संरचनात्मक एवं कार्यात्मक इकाई वृक्काणु (Nephron) द्वारा मूत्र निर्माण की क्रियाविधि का सचित्र वर्णन कीजिए। बोमन संपुट एवं केशिका गुच्छ (Glomerulus) का कार्य समझाइए।',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Long Descriptive Answer (5 Marks)',
      explanation: `Step-by-Step Marking Scheme (5 Marks):
1. Labeled Diagram of Nephron showing Glomerulus, Bowman\'s Capsule, Henle\'s loop, and Collecting Duct: [2 Marks]
2. Ultrafiltration process in Glomerulus & Bowman\'s capsule: [1 Mark]
3. Selective Reabsorption of Glucose, Amino Acids, Salts & Water in Tubular region: [1 Mark]
4. Tubular Secretion and Urine collection in Collecting Duct: [1 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 5 अंक):
1. वृक्काणु (नेफ्रॉन) का नामांकित चित्र (बोमन संपुट, ग्लोमेरुलस, हेनले का लूप, संग्रहक वाहिनी): [2 अंक]
2. परानिस्पंदन (Ultrafiltration): ग्लोमेरुलस में उच्च दाब पर रक्त का छनन: [1 अंक]
3. चयनात्मक पुनरावशोषण (Selective Reabsorption): ग्लूकोज, अमीनो अम्ल व जल का शरीर में अवशोषण: [1 अंक]
4. नलिका स्रावण एवं मूत्र का निर्माण व संग्रहक वाहिनी में जाना: [1 अंक]`
    }
  ];

  // Insert questions into Question collection
  const allBsebQuestions = [...bsebSecAQuestions, ...bsebSecBQuestions, ...bsebSecCQuestions];
  const savedBsebQuestions = [];
  for (const q of allBsebQuestions) {
    let doc = await Question.findOne({ questionText: q.questionText });
    if (!doc) {
      doc = await Question.create({
        ...q,
        examId: bseb10?._id,
        subjectId: sciSub?._id,
        topic: 'Science Board Paper'
      });
    }
    savedBsebQuestions.push(doc);
  }

  const secAQIds = savedBsebQuestions.slice(0, 4).map(q => q._id);
  const secBQIds = savedBsebQuestions.slice(4, 7).map(q => q._id);
  const secCQIds = savedBsebQuestions.slice(7).map(q => q._id);
  const allBsebQIds = savedBsebQuestions.map(q => q._id);

  // Create BSEB Test
  await Test.findOneAndUpdate(
    { title: 'बिहार बोर्ड 10वीं मैट्रिक परीक्षा - विज्ञान वार्षिक ऑफिशियल मॉडल पेपर 2026' },
    {
      $set: {
        title: 'बिहार बोर्ड 10वीं मैट्रिक परीक्षा - विज्ञान वार्षिक ऑफिशियल मॉडल पेपर 2026',
        description: 'BSEB पटना द्वारा जारी नवीनतम 2026 परीक्षा पैटर्न: खण्ड-अ वस्तुनिष्ठ बहुविकल्पीय प्रश्न (OMR), खण्ड-ब लघु उत्तरीय प्रश्न (2 अंक), खण्ड-स दीर्घ उत्तरीय प्रश्न (5 अंक) सचित्र व्याख्या व अंक योजना सहित।',
        examId: bseb10?._id,
        subjectId: sciSub?._id,
        type: 'sample_paper',
        isSamplePaper: true,
        board: 'BSEB',
        classLevel: 'Class 10',
        topic: 'विज्ञान संपूर्ण पाठ्यक्रम (Physics, Chemistry, Biology)',
        duration: 195,
        totalMarks: 80,
        positiveMarks: 1,
        negativeMarks: 0,
        difficulty: 'medium',
        isPublished: true,
        status: 'published',
        isFree: true,
        questionIds: allBsebQIds,
        sections: [
          { id: 'sec_a', name: 'खण्ड-अ: वस्तुनिष्ठ प्रश्न (Multiple Choice Questions - OMR)', positiveMarks: 1, negativeMarks: 0, questionIds: secAQIds },
          { id: 'sec_b', name: 'खण्ड-ब: लघु उत्तरीय प्रश्न (Short Answer Questions - 2 Marks each)', positiveMarks: 2, negativeMarks: 0, questionIds: secBQIds },
          { id: 'sec_c', name: 'खण्ड-स: दीर्घ उत्तरीय प्रश्न (Long Answer Questions - 5 Marks each)', positiveMarks: 5, negativeMarks: 0, questionIds: secCQIds }
        ]
      }
    },
    { upsert: true, new: true }
  );
  console.log('✓ BSEB 10th Science Model Paper created successfully.');

  // -------------------------------------------------------------
  // 2. CBSE CLASS 10TH MATHEMATICS STANDARD SAMPLE PAPER 2026
  // -------------------------------------------------------------
  console.log('Creating CBSE Class 10th Mathematics Standard Blueprint Model Paper...');
  
  const cbseQuestions = [
    {
      questionText: 'If HCF(306, 657) = 9, what is the LCM of (306, 657)?',
      questionTextHi: 'यदि HCF(306, 657) = 9 है, तो LCM(306, 657) का मान क्या होगा?',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: '22338', textHi: '22338' },
        { id: 'B', text: '22388', textHi: '22388' },
        { id: 'C', text: '23238', textHi: '23238' },
        { id: 'D', text: '22348', textHi: '22348' }
      ],
      correctAnswer: 'A',
      explanation: 'Formula: Product of two numbers = HCF * LCM. Therefore, LCM = (306 * 657) / 9 = 34 * 657 = 22338.',
      explanationHi: 'सूत्र: दो संख्याओं का गुणनफल = HCF × LCM। इसलिए LCM = (306 × 657) / 9 = 34 × 657 = 22,338।'
    },
    {
      questionText: 'If the quadratic equation 2x² - kx + 3 = 0 has two equal real roots, find the value of k.',
      questionTextHi: 'यदि द्विघात समीकरण 2x² - kx + 3 = 0 के दोनों मूल वास्तविक एवं समान हों, तो k का मान ज्ञात कीजिए।',
      questionType: 'single_choice',
      options: [
        { id: 'A', text: '± 2√6', textHi: '± 2√6' },
        { id: 'B', text: '± 4√6', textHi: '± 4√6' },
        { id: 'C', text: '± 24', textHi: '± 24' },
        { id: 'D', text: '± 6', textHi: '± 6' }
      ],
      correctAnswer: 'A',
      explanation: 'For equal real roots, Discriminant D = b² - 4ac = 0. Here (-k)² - 4(2)(3) = 0 => k² - 24 = 0 => k = ± √24 = ± 2√6.',
      explanationHi: 'समान मूलों हेतु विविक्तकर D = b² - 4ac = 0 होता है। (-k)² - 4(2)(3) = 0 => k² = 24 => k = ± 2√6।'
    },
    {
      questionText: 'Prove that √5 is an irrational number using the method of contradiction.',
      questionTextHi: 'विरोधाभास विधि (Method of Contradiction) द्वारा सिद्ध कीजिए कि √5 एक अपरिमेय संख्या है।',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Proof by Contradiction (Subjective)',
      explanation: `Step-by-Step Marking Scheme (3 Marks):
1. Step 1: Assume √5 is rational. Let √5 = a/b where a and b are co-prime integers (b ≠ 0). [0.5 Mark]
2. Step 2: Squaring both sides: 5 = a²/b² => a² = 5b². Thus 5 divides a², which implies 5 divides a (by Theorem). [1 Mark]
3. Step 3: Let a = 5c for some integer c. Then (5c)² = 5b² => 25c² = 5b² => b² = 5c². Thus 5 divides b², which implies 5 divides b. [1 Mark]
4. Step 4: Conclusion: 5 is a common factor of both a and b, contradicting the co-prime assumption. Hence √5 is irrational. [0.5 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 3 अंक):
1. चरण 1: माना √5 एक परिमेय संख्या है। √5 = a/b, जहाँ a और b सह-अभाज्य पूर्णांक हैं (b ≠ 0)। [0.5 अंक]
2. चरण 2: दोनों पक्षों का वर्ग करने पर: 5 = a²/b² => a² = 5b²। अतः 5, a² को विभाजित करता है, इसलिए 5, a को भी विभाजित करेगा। [1 अंक]
3. चरण 3: माना a = 5c। तब (5c)² = 5b² => 25c² = 5b² => b² = 5c²। अतः 5, b को भी विभाजित करता है। [1 अंक]
4. चरण 4: निष्कर्ष: a तथा b का एक उभयनिष्ठ गुणनखंड 5 है जो इस तथ्य का विरोध करता है कि a और b सह-अभाज्य हैं। अतः √5 एक अपरिमेय संख्या है। [0.5 अंक]`
    },
    {
      questionText: 'State and prove the Basic Proportionality Theorem (Thales\' Theorem).',
      questionTextHi: 'आधारभूत आनुपातिकता प्रमेय (थेल्स प्रमेय / Thales Theorem) का कथन लिखिए एवं इसे सिद्ध कीजिए।',
      questionType: 'subjective',
      options: [],
      correctAnswer: 'Geometric Proof (5 Marks)',
      explanation: `Step-by-Step Marking Scheme (5 Marks):
1. Statement and Given Figure with construction (drawing DM ⊥ AC and EN ⊥ AB, joining BE and CD): [1.5 Marks]
2. Area calculation of triangle ADE with respect to bases AD and AE: [1.5 Marks]
3. Proving Area(BDE) = Area(CDE) (triangles on same base DE between same parallels DE and BC): [1 Mark]
4. Final deduction AD / DB = AE / EC: [1 Mark]`,
      explanationHi: `चरणबद्ध अंक योजना (कुल 5 अंक):
1. कथन एवं रचना सहित स्वच्छ रेखाचित्र (DM ⊥ AC एवं EN ⊥ AB खींचना तथा BE व CD को मिलाना): [1.5 अंक]
2. आधार AD व AE के सापेक्ष त्रिभुज ADE के क्षेत्रफलों की गणना: [1.5 अंक]
3. सिद्ध करना कि ar(BDE) = ar(CDE) (समान आधार DE तथा समांतर रेखाओं DE व BC के बीच बने त्रिभुज): [1 अंक]
4. अंतिम निष्कर्ष AD / DB = AE / EC: [1 अंक]`
    }
  ];

  const savedCbseQuestions = [];
  for (const q of cbseQuestions) {
    let doc = await Question.findOne({ questionText: q.questionText });
    if (!doc) {
      doc = await Question.create({
        ...q,
        examId: cbse10?._id,
        subjectId: mathSub?._id,
        topic: 'Mathematics Blueprint Paper'
      });
    }
    savedCbseQuestions.push(doc);
  }

  const cbseQIds = savedCbseQuestions.map(q => q._id);

  await Test.findOneAndUpdate(
    { title: 'CBSE Class 10th Mathematics Standard - Official Board Model Mock Paper 2026' },
    {
      $set: {
        title: 'CBSE Class 10th Mathematics Standard - Official Board Model Mock Paper 2026',
        description: 'Strictly as per CBSE Board Blueprint: Section A (1-Mark MCQs), Section B (Short Answer Proofs), Section C (3-Mark Derivations) and Section D (5-Mark Geometric Theorems) with official step-wise marking schemes.',
        examId: cbse10?._id,
        subjectId: mathSub?._id,
        type: 'sample_paper',
        isSamplePaper: true,
        board: 'CBSE',
        classLevel: 'Class 10',
        topic: 'Real Numbers, Algebra, Coordinate Geometry, Triangles & Trigonometry',
        duration: 180,
        totalMarks: 80,
        positiveMarks: 1,
        negativeMarks: 0,
        difficulty: 'medium',
        isPublished: true,
        status: 'published',
        isFree: true,
        questionIds: cbseQIds,
        sections: [
          { id: 'cbse_sec_a', name: 'Section A: Multiple Choice Questions (1 Mark each)', positiveMarks: 1, negativeMarks: 0, questionIds: [cbseQIds[0], cbseQIds[1]] },
          { id: 'cbse_sec_b', name: 'Section B & C: Short Answer Type & Proofs (3 Marks each)', positiveMarks: 3, negativeMarks: 0, questionIds: [cbseQIds[2]] },
          { id: 'cbse_sec_d', name: 'Section D: Long Answer Geometric Theorems (5 Marks each)', positiveMarks: 5, negativeMarks: 0, questionIds: [cbseQIds[3]] }
        ]
      }
    },
    { upsert: true, new: true }
  );
  console.log('✓ CBSE 10th Mathematics Model Paper created successfully.');

  // -------------------------------------------------------------
  // 3. UP BOARD (UPMSP) CLASS 10TH MODEL QUESTION PAPER
  // -------------------------------------------------------------
  console.log('Creating UP Board Class 10th Model Paper...');

  await Test.findOneAndUpdate(
    { title: 'यूपी बोर्ड हाई स्कूल (Class 10th) - गणित 2026 मॉडल प्रश्न पत्र (OMR + Descriptive)' },
    {
      $set: {
        title: 'यूपी बोर्ड हाई स्कूल (Class 10th) - गणित 2026 मॉडल प्रश्न पत्र (OMR + Descriptive)',
        description: 'माध्यमिक शिक्षा परिषद उत्तर प्रदेश (UPMSP) प्रयागराज 70 अंक वार्षिक प्रणाली: 20 अंक OMR बहुविकल्पीय प्रश्न + 50 अंक वर्णनात्मक लघु एवं दीर्घ उत्तरीय प्रश्न।',
        examId: up10?._id,
        subjectId: mathSub?._id,
        type: 'sample_paper',
        isSamplePaper: true,
        board: 'UPMSP',
        classLevel: 'Class 10',
        topic: 'गणित संपूर्ण पाठ्यक्रम',
        duration: 195,
        totalMarks: 70,
        positiveMarks: 1,
        negativeMarks: 0,
        difficulty: 'medium',
        isPublished: true,
        status: 'published',
        isFree: true,
        questionIds: cbseQIds,
        sections: [
          { id: 'up_sec_a', name: 'खण्ड अ: 20 बहुविकल्पीय प्रश्न (OMR शीट आधारित - 20 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [cbseQIds[0], cbseQIds[1]] },
          { id: 'up_sec_b', name: 'खण्ड ब: 50 अंक वर्णनात्मक प्रश्न (लघु एवं दीर्घ उत्तरीय)', positiveMarks: 4, negativeMarks: 0, questionIds: [cbseQIds[2], cbseQIds[3]] }
        ]
      }
    },
    { upsert: true, new: true }
  );
  console.log('✓ UP Board 10th Mathematics Model Paper created successfully.');

  // Flush in-memory cache
  cacheEngine.invalidateByTag('tests');
  console.log('Invalidated tests cache successfully.');

  const total = await Test.countDocuments({ isSamplePaper: true });
  console.log(`Total sample papers now available: ${total}`);

  await mongoose.disconnect();
  console.log('Database seeding finished cleanly!');
}

seedRichBoardSamplePapers().catch(err => {
  console.error('Fatal error in seeding:', err);
  process.exit(1);
});
