import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Test } from '../models/Test.js';
import { Note } from '../models/Note.js';
import { cacheEngine } from '../utils/cache.js';

async function seedBoardContent() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas...');

  const cbse10 = await Exam.findOne({ slug: 'cbse-class-10-board' });
  const bseb10 = await Exam.findOne({ slug: 'bihar-board-class-10-matric' });
  const up10 = await Exam.findOne({ slug: 'up-board-class-10-high-school' });
  const icse10 = await Exam.findOne({ slug: 'icse-board-class-10' });
  const cbse12 = await Exam.findOne({ slug: 'cbse-class-12-board' });
  const bseb12 = await Exam.findOne({ slug: 'bihar-board-class-12-inter' });

  const mathSub = await Subject.findOne({ slug: 'mathematics-ganit' });
  const sciSub = await Subject.findOne({ slug: 'science-vigyan' });
  const sstSub = await Subject.findOne({ slug: 'social-science-samajik-vigyan' });
  const sanskritSub = await Subject.findOne({ slug: 'sanskrit-shemushi-piyusham' });
  const physicsSub = await Subject.findOne({ slug: 'physics-bhautik-vigyan-senior' });
  const chemSub = await Subject.findOne({ slug: 'chemistry-rasayan-vigyan-senior' });

  console.log('Found exams and subjects. Creating official Board Mock Tests...');

  // 1. MOCK TESTS
  const mockTestsToSeed = [
    // CBSE 10
    {
      title: 'CBSE Class 10th Mathematics Standard - Official Board Model Mock Paper 2026',
      description: 'Full length 3-hour Board examination paper covering Real Numbers, Algebra, Geometry, Trigonometry, Mensuration & Statistics strictly as per CBSE Blueprints.',
      examId: cbse10?._id,
      subjectId: mathSub?._id,
      type: 'full_mock',
      duration: 180,
      totalMarks: 80,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'sec_a', name: 'Section A: Multiple Choice Questions (20 Marks)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'sec_b', name: 'Section B: Short Answer Type I (10 Marks)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'sec_c', name: 'Section C: Short Answer Type II (18 Marks)', positiveMarks: 3, negativeMarks: 0, questionIds: [] },
        { id: 'sec_d', name: 'Section D: Long Answer Type (20 Marks)', positiveMarks: 5, negativeMarks: 0, questionIds: [] },
        { id: 'sec_e', name: 'Section E: Case-Based Integrated Units (12 Marks)', positiveMarks: 4, negativeMarks: 0, questionIds: [] }
      ]
    },
    {
      title: 'CBSE Class 10th Science - Theory & Practical-Based Full Mock Paper 2026',
      description: 'Comprehensive 80-mark blueprint mock covering Chemical Substances, World of Living, Natural Phenomena, Effects of Current & Natural Resources.',
      examId: cbse10?._id,
      subjectId: sciSub?._id,
      type: 'full_mock',
      duration: 180,
      totalMarks: 80,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'sec_sci_a', name: 'Section A: Objective & Assertion-Reason (20 Qs)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sci_b', name: 'Section B: Very Short Answer (6 Qs)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sci_c', name: 'Section C: Short Answer (7 Qs)', positiveMarks: 3, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sci_d', name: 'Section D: Long Answer (3 Qs)', positiveMarks: 5, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sci_e', name: 'Section E: Case Study Competency (3 Qs)', positiveMarks: 4, negativeMarks: 0, questionIds: [] }
      ]
    },
    {
      title: 'CBSE Class 10th Social Science - Full Syllabus Practice Mock Test',
      description: 'Official format coverage of History (India & Contemporary World II), Geography (Contemporary India II), Political Science (Democratic Politics II) & Economics.',
      examId: cbse10?._id,
      subjectId: sstSub?._id,
      type: 'full_mock',
      duration: 180,
      totalMarks: 80,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'sec_sst_a', name: 'Section A: Objective MCQs (20 Marks)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sst_b', name: 'Section B: Short Answer Type (8 Marks)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sst_c', name: 'Section C: Short-Answer (15 Marks)', positiveMarks: 3, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sst_d', name: 'Section D: Long-Answer (20 Marks)', positiveMarks: 5, negativeMarks: 0, questionIds: [] },
        { id: 'sec_sst_e', name: 'Section E: Case Based & Map Work (17 Marks)', positiveMarks: 4, negativeMarks: 0, questionIds: [] }
      ]
    },

    // BSEB 10 (BIHAR BOARD MATRIC)
    {
      title: 'बिहार बोर्ड 10वीं मैट्रिक परीक्षा - गणित वार्षिक मॉडल सेट 01 (100 Marks)',
      description: 'बिहार विद्यालय परीक्षा समिति (BSEB) द्वारा निर्धारित नवीनतम पैटर्न पर आधारित: 100 वस्तुनिष्ठ प्रश्नों में से किन्हीं 50 का चयन, 30 लघु उत्तरीय एवं 8 दीर्घ उत्तरीय प्रश्न।',
      examId: bseb10?._id,
      subjectId: mathSub?._id,
      type: 'full_mock',
      duration: 195,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'bseb_sec_a', name: 'खण्ड-अ: 100 वस्तुनिष्ठ प्रश्न (किन्हीं 50 के उत्तर दें - 50 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'bseb_sec_b', name: 'खण्ड-ब: लघु उत्तरीय प्रश्न (15 प्रश्न × 2 अंक = 30 अंक)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'bseb_sec_c', name: 'खण्ड-स: दीर्घ उत्तरीय प्रश्न (4 प्रश्न × 5 अंक = 20 अंक)', positiveMarks: 5, negativeMarks: 0, questionIds: [] }
      ]
    },
    {
      title: 'बिहार बोर्ड 10वीं मैट्रिक परीक्षा - विज्ञान सैद्धांतिक मॉडल पेपर (80 Marks)',
      description: 'भौतिकी, रसायनशास्त्र एवं जीवविज्ञान का संपूर्ण संकलन। 80 वस्तुनिष्ठ प्रश्नों में से 40 का चयन तथा गैर-वस्तुनिष्ठ खंड।',
      examId: bseb10?._id,
      subjectId: sciSub?._id,
      type: 'full_mock',
      duration: 165,
      totalMarks: 80,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'bseb_sci_a', name: 'खण्ड-अ: वस्तुनिष्ठ प्रश्न (40 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'bseb_sci_b', name: 'खण्ड-ब: भौतिकी/रसायन/जीवविज्ञान लघु एवं दीर्घ उत्तरीय (40 अंक)', positiveMarks: 2, negativeMarks: 0, questionIds: [] }
      ]
    },
    {
      title: 'बिहार बोर्ड 10वीं मैट्रिक परीक्षा - संस्कृत (पीयूषम्) मॉडल सेट 2026',
      description: 'संस्कृत व्याकरण, संधि, समास, कारक, प्रत्यय, अपठित गद्यांश एवं पीयूषम् पाठ्यपुस्तक के प्रमुख अध्यायों का समग्र मॉडल पेपर।',
      examId: bseb10?._id,
      subjectId: sanskritSub?._id,
      type: 'full_mock',
      duration: 195,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'bseb_sans_a', name: 'खण्ड-अ: वस्तुनिष्ठ प्रश्न (50 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'bseb_sans_b', name: 'खण्ड-ब: अपठित गद्यांश, पत्र लेखन, अनुच्छेद एवं अनुवाद (50 अंक)', positiveMarks: 5, negativeMarks: 0, questionIds: [] }
      ]
    },

    // UP BOARD 10
    {
      title: 'यूपी बोर्ड हाई स्कूल (Class 10th) - गणित 2026 मॉडल प्रश्न पत्र (OMR + Descriptive)',
      description: 'माध्यमिक शिक्षा परिषद उत्तर प्रदेश (UPMSP) 70 अंक परीक्षा प्रणाली: 20 अंक OMR शीट आधारित बहुविकल्पीय प्रश्न + 50 अंक वर्णनात्मक खंड।',
      examId: up10?._id,
      subjectId: mathSub?._id,
      type: 'full_mock',
      duration: 195,
      totalMarks: 70,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'up_sec_a', name: 'खण्ड अ: 20 बहुविकल्पीय प्रश्न (OMR शीट हेतु - 20 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'up_sec_b', name: 'खण्ड ब: 50 अंक वर्णनात्मक प्रश्न', positiveMarks: 4, negativeMarks: 0, questionIds: [] }
      ]
    },

    // CBSE 12
    {
      title: 'CBSE Class 12th Physics - Theory Board Examination Mock Paper 2026',
      description: 'Full 70-mark Physics board examination covering Electrostatics, Magnetism, Optics, Modern Physics & Semiconductor Devices.',
      examId: cbse12?._id,
      subjectId: physicsSub?._id,
      type: 'full_mock',
      duration: 180,
      totalMarks: 70,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'hard',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'cbse12_phy_a', name: 'Section A: 16 Objective Qs (1 Mark each)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'cbse12_phy_b', name: 'Section B: 5 Very Short Answer Qs (2 Marks each)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'cbse12_phy_c', name: 'Section C: 7 Short Answer Qs (3 Marks each)', positiveMarks: 3, negativeMarks: 0, questionIds: [] },
        { id: 'cbse12_phy_d', name: 'Section D: 2 Case Study Qs (4 Marks each)', positiveMarks: 4, negativeMarks: 0, questionIds: [] },
        { id: 'cbse12_phy_e', name: 'Section E: 3 Long Answer Qs (5 Marks each)', positiveMarks: 5, negativeMarks: 0, questionIds: [] }
      ]
    },

    // BSEB 12
    {
      title: 'बिहार बोर्ड 12वीं (इंटरमीडिएट) - भौतिक विज्ञान (Physics) वार्षिक मॉडल पेपर 2026',
      description: '70 अंकों का सैद्धांतिक प्रश्न पत्र: 70 वस्तुनिष्ठ प्रश्नों में से किन्हीं 35 के उत्तर दें + लघु एवं दीर्घ उत्तरीय प्रश्न।',
      examId: bseb12?._id,
      subjectId: physicsSub?._id,
      type: 'full_mock',
      duration: 195,
      totalMarks: 70,
      positiveMarks: 1,
      negativeMarks: 0,
      difficulty: 'medium',
      isPublished: true,
      status: 'published',
      isFree: true,
      sections: [
        { id: 'bseb12_phy_a', name: 'खण्ड-अ: 70 वस्तुनिष्ठ प्रश्न (किन्हीं 35 के उत्तर दें - 35 अंक)', positiveMarks: 1, negativeMarks: 0, questionIds: [] },
        { id: 'bseb12_phy_b', name: 'खण्ड-ब: 20 लघु उत्तरीय प्रश्न (किन्हीं 10 के उत्तर दें - 20 अंक)', positiveMarks: 2, negativeMarks: 0, questionIds: [] },
        { id: 'bseb12_phy_c', name: 'खण्ड-स: 6 दीर्घ उत्तरीय प्रश्न (किन्हीं 3 के उत्तर दें - 15 अंक)', positiveMarks: 5, negativeMarks: 0, questionIds: [] }
      ]
    }
  ];

  for (const mData of mockTestsToSeed) {
    if (!mData.examId) continue;
    const existing = await Test.findOne({ title: mData.title, examId: mData.examId });
    if (!existing) {
      await Test.create(mData);
      console.log(`+ Created Mock Test: ${mData.title}`);
    } else {
      console.log(`~ Mock Test already exists: ${mData.title}`);
    }
  }

  console.log('Seeding official Revision Notes & Formula Capsules...');

  // 2. NOTES
  const notesToSeed = [
    {
      title: 'Class 10th Mathematics: Real Numbers & Polynomials Complete Concept & Theorem Notes',
      subject: 'Mathematics (गणित)',
      subjectId: mathSub?._id,
      examIds: [cbse10?._id, bseb10?._id, up10?._id, icse10?._id].filter(Boolean),
      examName: 'CBSE & State Board Class 10th',
      materialType: 'revision_notes',
      readTimeMinutes: 10,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# Class 10th Mathematics: Real Numbers & Polynomials

## 1. Fundamental Theorem of Arithmetic
Every composite number can be expressed (factorised) as a product of primes, and this factorisation is unique, apart from the order in which the prime factors occur.

$$\\text{Composite Number} = p_1^{a_1} \\cdot p_2^{a_2} \\cdots p_k^{a_k}$$

### Golden Rule for Two Positive Integers $a$ and $b$:
$$\\text{HCF}(a, b) \\times \\text{LCM}(a, b) = a \\times b$$

> **Important Board Note:** This relation holds true ONLY for two numbers, not for three or more numbers!

---

## 2. Irrational Numbers Proof
To prove $\\sqrt{2}, \\sqrt{3}, \\sqrt{5}$ or $3 + 2\\sqrt{5}$ is irrational:
1. Assume the contrary, that $\\sqrt{p} = \\frac{a}{b}$ where $a, b$ are coprime integers ($b \\neq 0$).
2. Square both sides: $p b^2 = a^2 \\implies p$ divides $a^2 \\implies p$ divides $a$.
3. Substitute $a = p c$ into the equation: $p b^2 = p^2 c^2 \\implies b^2 = p c^2 \\implies p$ divides $b$.
4. Hence, $p$ is a common factor of both $a$ and $b$, contradicting that $a$ and $b$ are coprime.
5. Therefore, $\\sqrt{p}$ is irrational.

---

## 3. Polynomials (बहुपद)
A quadratic polynomial is of the form $P(x) = a x^2 + b x + c$ ($a \\neq 0$).

### Relationship Between Zeroes and Coefficients:
Let $\\alpha$ and $\\beta$ be the zeroes of $P(x)$:
- **Sum of zeroes:** $\\alpha + \\beta = -\\frac{b}{a} = -\\frac{\\text{Coefficient of } x}{\\text{Coefficient of } x^2}$
- **Product of zeroes:** $\\alpha \\cdot \\beta = \\frac{c}{a} = \\frac{\\text{Constant term}}{\\text{Coefficient of } x^2}$

### Forming a Quadratic Polynomial:
$$k \\left[ x^2 - (\\alpha + \\beta) x + \\alpha\\beta \\right]$$
`
    },
    {
      title: 'Class 10th Mathematics: Trigonometry All Formulae, Identities & Height & Distances Cheat Sheet',
      subject: 'Mathematics (गणित)',
      subjectId: mathSub?._id,
      examIds: [cbse10?._id, bseb10?._id, up10?._id].filter(Boolean),
      examName: 'Class 10th Board Exams',
      materialType: 'formula_sheet',
      readTimeMinutes: 8,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# Trigonometry (त्रिकोणमिति) - All Formulae & Key Proofs

## 1. Trigonometric Ratios (Right Triangle $\\triangle ABC$, $\\angle B = 90^\\circ$)
- $\\sin \\theta = \\frac{\\text{Perpendicular}}{\\text{Hypotenuse}} = \\frac{P}{H}$
- $\\cos \\theta = \\frac{\\text{Base}}{\\text{Hypotenuse}} = \\frac{B}{H}$
- $\\tan \\theta = \\frac{\\text{Perpendicular}}{\\text{Base}} = \\frac{P}{B}$
- $\\csc \\theta = \\frac{1}{\\sin \\theta} = \\frac{H}{P}$
- $\\sec \\theta = \\frac{1}{\\cos \\theta} = \\frac{H}{B}$
- $\\cot \\theta = \\frac{1}{\\tan \\theta} = \\frac{B}{P}$

---

## 2. Standard Angle Values Table (0° to 90°)
| Ratio | 0° | 30° | 45° | 60° | 90° |
|---|---|---|---|---|---|
| $\\sin \\theta$ | 0 | $1/2$ | $1/\\sqrt{2}$ | $\\sqrt{3}/2$ | 1 |
| $\\cos \\theta$ | 1 | $\\sqrt{3}/2$ | $1/\\sqrt{2}$ | $1/2$ | 0 |
| $\\tan \\theta$ | 0 | $1/\\sqrt{3}$ | 1 | $\\sqrt{3}$ | $\\infty$ (ND) |

---

## 3. Fundamental Pythagorean Identities
1. $\\sin^2 \\theta + \\cos^2 \\theta = 1$
2. $1 + \\tan^2 \\theta = \\sec^2 \\theta \\implies \\sec^2 \\theta - \\tan^2 \\theta = 1$
3. $1 + \\cot^2 \\theta = \\csc^2 \\theta \\implies \\csc^2 \\theta - \\cot^2 \\theta = 1$

---

## 4. Heights and Distances
- **Angle of Elevation (उन्नयन कोण):** Line of sight above the horizontal level.
- **Angle of Depression (अवनमन कोण):** Line of sight below the horizontal level.
`
    },
    {
      title: 'Class 10th Science: Chemical Reactions & Equations - Types, Balancing & Board Key Notes',
      subject: 'Science (विज्ञान)',
      subjectId: sciSub?._id,
      examIds: [cbse10?._id, bseb10?._id, up10?._id, icse10?._id].filter(Boolean),
      examName: 'Class 10th Board Exams',
      materialType: 'revision_notes',
      readTimeMinutes: 12,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# Class 10 Science: Chemical Reactions and Equations

## 1. Indicators of a Chemical Reaction
A chemical reaction has occurred if there is:
1. Change in state (ठोस, द्रव, गैस में परिवर्तन)
2. Change in colour (रंग में परिवर्तन)
3. Evolution of a gas (गैस का उत्सर्जन)
4. Change in temperature (तापमान में परिवर्तन)

---

## 2. Major Types of Chemical Reactions
### A. Combination Reaction (संयोजन अभिक्रिया)
Two or more reactants combine to form a single product:
$$\\text{CaO (Quick lime)} + \\text{H}_2\\text{O} \\longrightarrow \\text{Ca(OH)}_2 \\text{ (Slaked lime)} + \\text{Heat}$$

### B. Decomposition Reaction (वियोजन / अपघटन अभिक्रिया)
A single reactant breaks down into simpler products. Requires Energy (Heat, Light, or Electricity):
1. **Thermal Decomposition:** $2\\text{FeSO}_4 \\xrightarrow{\\Delta} \\text{Fe}_2\\text{O}_3 + \\text{SO}_2 + \\text{SO}_3$
2. **Electrolytic Decomposition:** $2\\text{H}_2\\text{O} \\xrightarrow{\\text{Electricity}} 2\\text{H}_2 + \\text{O}_2$
3. **Photochemical Decomposition:** $2\\text{AgCl} \\xrightarrow{\\text{Sunlight}} 2\\text{Ag} + \\text{Cl}_2$ *(Used in Black & White photography)*

### C. Displacement Reaction (विस्थापन अभिक्रिया)
A more reactive element displaces a less reactive element:
$$\\text{Fe} + \\text{CuSO}_4 \\text{ (Blue)} \\longrightarrow \\text{FeSO}_4 \\text{ (Pale green)} + \\text{Cu}$$

### D. Double Displacement Reaction (द्विविस्थापन अभिक्रिया)
Mutual exchange of ions between reactants. Usually forms a precipitate:
$$\\text{Na}_2\\text{SO}_4 + \\text{BaCl}_2 \\longrightarrow \\text{BaSO}_4 \\downarrow \\text{ (White ppt)} + 2\\text{NaCl}$$

### E. Redox Reactions (उपचयन एवं अपचयन)
- **Oxidation (उपचयन):** Gain of Oxygen OR Loss of Hydrogen.
- **Reduction (अपचयन):** Loss of Oxygen OR Gain of Hydrogen.
`
    },
    {
      title: 'Class 10th Science: Electricity & Magnetic Effects - All Formulae & Right Hand Thumb Rules',
      subject: 'Science (विज्ञान)',
      subjectId: sciSub?._id,
      examIds: [cbse10?._id, bseb10?._id, up10?._id].filter(Boolean),
      examName: 'Class 10th Board Exams',
      materialType: 'formula_sheet',
      readTimeMinutes: 9,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# Class 10th Science: Electricity (विद्युत) & Magnetism

## 1. Electric Current & Potential
- **Current ($I$):** $I = \\frac{Q}{t}$ (SI Unit: Ampere, A)
- **Potential Difference ($V$):** $V = \\frac{W}{Q}$ (SI Unit: Volt, V)

---

## 2. Ohm's Law & Resistance
$$V = I \\cdot R$$
- **Resistance ($R$):** $R = \\rho \\frac{l}{A}$
  - $l$ = length of conductor
  - $A$ = cross-sectional area
  - $\\rho$ = resistivity (SI Unit: $\\Omega \\cdot m$)

### Resistors in Series:
$$R_s = R_1 + R_2 + R_3 + \\dots$$

### Resistors in Parallel:
$$\\frac{1}{R_p} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3} + \\dots$$

---

## 3. Heating Effect & Electric Power
- **Joule's Law of Heating:** $H = I^2 R t = V I t = \\frac{V^2}{R} t$
- **Electric Power ($P$):** $P = V I = I^2 R = \\frac{V^2}{R}$
- **Commercial Unit of Electrical Energy:**
  $$1 \\text{ kWh} = 3.6 \\times 10^6 \\text{ Joules}$$

---

## 4. Magnetic Rules
- **Maxwell's Right-Hand Thumb Rule:** Thumb points in current direction; curled fingers indicate circular magnetic field lines.
- **Fleming's Left-Hand Rule (Electric Motor):**
  - **F**ather = **F**orce (Thumb)
  - **M**other = **M**agnetic Field (Forefinger)
  - **C**hild = **C**urrent (Center finger)
`
    },
    {
      title: 'बिहार बोर्ड 10वीं: संस्कृत पीयूषम् - प्रमुख संधि, समास, कारक एवं अनुवाद नियम',
      subject: 'Sanskrit (संस्कृत - शेमुषी / पीयूषम्)',
      subjectId: sanskritSub?._id,
      examIds: [bseb10?._id].filter(Boolean),
      examName: 'Bihar Board 10th Matric',
      materialType: 'revision_notes',
      readTimeMinutes: 10,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# बिहार बोर्ड मैट्रिक परीक्षा: संस्कृत (पीयूषम्) अध्ययन सामग्री

## 1. प्रमुख संधि सूत्र एवं उदाहरण
### अ. स्वर संधि (अच् संधि)
1. **दीर्घ संधि (अकः सवर्णे दीर्घः):**
   - देव + आलयः = देवालयः
   - विद्या + अर्थी = विद्यार्थी
   - गिरि + ईशः = गिरीशः
   - भानु + उदयः = भानूदयः

2. **गुण संधि (आद्गुणः):**
   - उप + इन्द्रः = उपेन्द्रः
   - महा + ईशः = महेशः
   - सूर्य + उदयः = सूर्योदयः
   - देव + ऋषिः = देवर्षिः

3. **वृद्धि संधि (वृद्धिरेचि):**
   - एक + एकम् = एकैकम्
   - महा + ओषधिः = महौषधिः

---

## 2. समास परिचय एवं विग्रह
- **अव्ययीभाव समास:** पूर्वपद प्रधान एवं अव्यय होता है (उदा. यथाशक्ति = शक्तिम् अनतिक्रम्य, उपग्रामम् = ग्रामस्य समीपम्)।
- **तत्पुरुष समास:** उत्तरपद प्रधान (उदा. राजपुत्रः = राज्ञः पुत्रः)।
- **कर्मधारय समास:** विशेषण-विशेष्य भाव (उदा. नीलोत्पलम् = नीलम् उत्पलम्)।
- **द्विगु समास:** पूर्वपद संख्यावाची (उदा. पंचवटी = पंचानां वटानां समाहारः, त्रिभुवनम्)।
- **द्वन्द्व समास:** दोनों पद प्रधान (उदा. रामलक्ष्मणौ = रामः च लक्ष्मणः च)।
- **बहुव्रीहि समास:** अन्य पद प्रधान (उदा. लंबोदरः = लम्बम् उदरं यस्य सः गणेशः)।

---

## 3. महत्वपूर्ण कारक एवं उपपद विभक्ति नियम
- **अभितः, परितः, उभयतः, निकषा** के योग में **द्वितीया विभक्ति** होती है (उदा. ग्रामं परितः वृक्षाः सन्ति)।
- **सह, साकम्, सार्धम्** के योग में **तृतीया विभक्ति** होती है (उदा. रामेण सह सीता वनं गतवती)।
- **येनाङ्गविकारः** - जिस अंग में विकार हो उसमें तृतीया (उदा. सः पादेन खञ्जः अस्ति)।
- **दा (दानार्थानां)** एवं **नमः, स्वस्ति, स्वाहा** के योग में **चतुर्थी विभक्ति** (उदा. नृपः निर्धनाय धनं ददाति, श्री गणेशाय नमः)।
- **भीत्रार्थानां भयहेतुः** - भय एवं रक्षा के योग में **पञ्चमी विभक्ति** (उदा. सः चोरात् बिभेति, वृक्षात् पत्राणि पतन्ति)।
`
    },
    {
      title: 'Class 12th Physics: Electrostatics & Current Electricity High-Yield Formula Sheet',
      subject: 'Physics (भौतिक विज्ञान - Class 11/12)',
      subjectId: physicsSub?._id,
      examIds: [cbse12?._id, bseb12?._id].filter(Boolean),
      examName: 'Class 12th Senior Board Exams',
      materialType: 'formula_sheet',
      readTimeMinutes: 11,
      isFree: true,
      status: 'published',
      isPublished: true,
      contentMarkdown: `# Class 12 Physics: Electrostatics & Current Electricity

## 1. Coulomb's Law & Electric Field
- **Coulomb's Law in Vector Form:**
  $$\\vec{F}_{12} = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q_1 q_2}{r^2} \\hat{r}_{21}$$
  where $\\frac{1}{4\\pi\\varepsilon_0} = 9 \\times 10^9 \\text{ N}\\cdot\\text{m}^2/\\text{C}^2$
- **Electric Field due to Point Charge:**
  $$E = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q}{r^2}$$

---

## 2. Gauss's Law Applications
$$\\oint \\vec{E} \\cdot d\\vec{A} = \\frac{q_{\\text{enclosed}}}{\\varepsilon_0}$$
1. **Infinitely Long Wire:** $E = \\frac{\\lambda}{2\\pi\\varepsilon_0 r}$
2. **Infinite Sheet of Charge:** $E = \\frac{\\sigma}{2\\varepsilon_0}$
3. **Spherical Shell:**
   - Outside ($r > R$): $E = \\frac{q}{4\\pi\\varepsilon_0 r^2}$
   - Inside ($r < R$): $E = 0$

---

## 3. Capacitance & Energy
- **Parallel Plate Capacitor:** $C = \\frac{K \\varepsilon_0 A}{d}$
- **Energy Stored:** $U = \\frac{1}{2} C V^2 = \\frac{Q^2}{2C} = \\frac{1}{2} Q V$
`
    }
  ];

  for (const nData of notesToSeed) {
    const existing = await Note.findOne({ title: nData.title });
    if (!existing) {
      await Note.create(nData);
      console.log(`+ Created Note: ${nData.title}`);
    } else {
      console.log(`~ Note already exists: ${nData.title}`);
    }
  }

  // Flush backend cache
  await cacheEngine.delPattern('*');
  console.log('✓ Cache cleared successfully.');
  await mongoose.disconnect();
  console.log('Finished seeding board content.');
}

seedBoardContent().catch(err => {
  console.error('Error seeding board content:', err);
  process.exit(1);
});
