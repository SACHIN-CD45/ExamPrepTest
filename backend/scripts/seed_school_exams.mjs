import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

await mongoose.connect(process.env.MONGODB_URI);

const Exam = mongoose.model('Exam', new mongoose.Schema({}, { strict: false }));
const Category = mongoose.model('Category', new mongoose.Schema({}, { strict: false }));
const PreparationGroup = mongoose.model('PreparationGroup', new mongoose.Schema({}, { strict: false }));
const Subject = mongoose.model('Subject', new mongoose.Schema({}, { strict: false }));
const Chapter = mongoose.model('Chapter', new mongoose.Schema({}, { strict: false }));

console.log('--- 1. SEEDING / ENSURING SCHOOL CURRICULUM SUBJECTS ---');

const schoolSubjectsDef = [
  {
    name: 'Mathematics (गणित)',
    slug: 'mathematics-class-10',
    icon: 'Calculator',
    description: 'NCERT & State Board Mathematics: Real Numbers, Polynomials, Linear & Quadratic Equations, Arithmetic Progressions, Triangles, Coordinate Geometry, Trigonometry, Circles, Surface Areas & Volumes, Statistics, Probability.',
    chapters: [
      { name: 'Real Numbers (वास्तविक संख्याएँ)', description: 'Euclid Division Lemma, Fundamental Theorem of Arithmetic, Irrational Numbers Proof, Decimal Expansions.' },
      { name: 'Polynomials (बहुपद)', description: 'Geometrical Meaning of Zeroes, Relationship between Zeroes and Coefficients, Division Algorithm for Polynomials.' },
      { name: 'Pair of Linear Equations in Two Variables (दो चर वाले रैखिक समीकरण)', description: 'Graphical Method, Substitution Method, Elimination Method, Cross-Multiplication Method.' },
      { name: 'Quadratic Equations (द्विघात समीकरण)', description: 'Standard Form, Factorization Method, Completing the Square, Quadratic Formula, Nature of Roots.' },
      { name: 'Arithmetic Progressions - AP (समांतर श्रेढ़ी)', description: 'General Term of AP, nth Term Formula, Sum of First n Terms, Word Problems on Daily Life.' },
      { name: 'Triangles & Similarity (त्रिभुज)', description: 'Basic Proportionality Theorem (Thales Theorem), Similarity Criteria (AAA, SSS, SAS), Area of Similar Triangles, Pythagoras Theorem.' },
      { name: 'Coordinate Geometry (निर्देशांक ज्यामिति)', description: 'Distance Formula, Section Formula, Area of a Triangle, Collinearity Condition.' },
      { name: 'Introduction to Trigonometry & Identities (त्रिकोणमिति)', description: 'Trigonometric Ratios of Acute Angles, Values at 0/30/45/60/90, Trigonometric Identities (sin²θ+cos²θ=1).' },
      { name: 'Some Applications of Trigonometry - Heights & Distances (त्रिकोणमिति के अनुप्रयोग)', description: 'Angle of Elevation, Angle of Depression, Height of Towers, Buildings, Trees with Diagrams.' },
      { name: 'Circles (वृत्त)', description: 'Tangents to a Circle, Theorem on Radius and Tangent perpendicularity, Lengths of Tangents from External Point.' },
      { name: 'Areas Related to Circles (वृत्तों से संबंधित क्षेत्रफल)', description: 'Perimeter & Area of Circle, Sector and Segment Area, Combination of Plane Figures.' },
      { name: 'Surface Areas and Volumes (पृष्ठीय क्षेत्रफल एवं आयतन)', description: 'Cube, Cuboid, Cylinder, Cone, Sphere, Hemisphere, Frustum of a Cone, Conversion of Solids.' },
      { name: 'Statistics (सांख्यिकी)', description: 'Mean of Grouped Data (Direct, Assumed Mean, Step-Deviation), Mode of Grouped Data, Median, Cumulative Frequency Ogive.' },
      { name: 'Probability (प्रायिकता)', description: 'Classical Definition of Probability, Events, Cards, Dice, Coin Tossing Problems.' }
    ]
  },
  {
    name: 'Science (विज्ञान - Physics, Chem, Bio)',
    slug: 'science-class-10',
    icon: 'Atom',
    description: 'NCERT & Board Science: Chemical Reactions, Acids-Bases, Metals, Life Processes, Reproduction, Heredity, Light, Electricity, Magnetism.',
    chapters: [
      { name: 'Chemical Reactions and Equations (रासायनिक अभिक्रियाएं एवं समीकरण)', description: 'Balancing Chemical Equations, Types of Reactions: Combination, Decomposition, Displacement, Redox, Corrosion & Rancidity.' },
      { name: 'Acids, Bases and Salts (अम्ल, क्षारक एवं लवण)', description: 'Chemical Properties, pH Scale in Daily Life, Preparation of Bleaching Powder, Baking Soda, Washing Soda, Plaster of Paris.' },
      { name: 'Metals and Non-metals (धातु एवं अधातु)', description: 'Physical and Chemical Properties, Reactivity Series, Extraction of Metals, Refining, Corrosion Prevention.' },
      { name: 'Carbon and its Compounds (कार्बन एवं उसके यौगिक)', description: 'Covalent Bonding, Versatile Nature of Carbon, Homologous Series, Functional Groups, IUPAC Nomenclature, Soaps & Detergents.' },
      { name: 'Periodic Classification of Elements (तत्वों का आवर्त वर्गीकरण)', description: 'Mendeleev Periodic Table, Modern Periodic Table, Trends in Groups and Periods: Valency, Atomic Size, Metallic Character.' },
      { name: 'Life Processes (जैव प्रक्रम)', description: 'Nutrition (Autotrophic/Heterotrophic), Respiration (Aerobic/Anaerobic), Transportation in Humans & Plants, Excretion (Nephron).' },
      { name: 'Control and Coordination (नियंत्रण एवं समन्वय)', description: 'Nervous System, Reflex Arc, Human Brain Structure, Plant Hormones (Auxin, Gibberellin), Animal Endocrine Glands.' },
      { name: 'How do Organisms Reproduce (जीव जनन कैसे करते हैं)', description: 'Asexual Reproduction (Fission, Budding, Regeneration), Sexual Reproduction in Flowering Plants, Human Reproductive System.' },
      { name: 'Heredity and Evolution (आनुवंशिकता एवं जैव विकास)', description: 'Mendel Laws of Inheritance, Monohybrid & Dihybrid Cross, Sex Determination in Humans.' },
      { name: 'Light - Reflection and Refraction (प्रकाश - परावर्तन तथा अपवर्तन)', description: 'Spherical Mirrors (Concave/Convex), Mirror Formula, Magnification, Refraction, Snell Law, Lens Formula, Power of Lens.' },
      { name: 'The Human Eye and the Colourful World (मानव नेत्र तथा रंगबिरंगा संसार)', description: 'Structure of Eye, Defects of Vision (Myopia, Hypermetropia) & Corrections, Dispersion of Light, Atmospheric Refraction.' },
      { name: 'Electricity (विद्युत)', description: 'Electric Current, Potential Difference (Voltmeter), Ohm Law, Resistance Factors, Resistors in Series & Parallel, Joule Heating Effect.' },
      { name: 'Magnetic Effects of Electric Current (विद्युत धारा के चुंबकीय प्रभाव)', description: 'Magnetic Field Lines, Right Hand Thumb Rule, Solenoid, Fleming Left Hand Rule, Electric Motor, Electromagnetic Induction, AC/DC.' },
      { name: 'Our Environment & Sustainable Management (हमारा पर्यावरण)', description: 'Ecosystem Components, Food Chains and Food Webs, Biomagnification, Ozone Layer Depletion, Waste Management.' }
    ]
  },
  {
    name: 'Social Science (सामाजिक विज्ञान)',
    slug: 'social-science-class-10',
    icon: 'Globe',
    description: 'History (इतिहास), Geography (भूगोल), Political Science (नागरिक शास्त्र / राजनीति विज्ञान), Economics (अर्थशास्त्र).',
    chapters: [
      { name: 'The Rise of Nationalism in Europe (यूरोप में राष्ट्रवाद का उदय)', description: 'French Revolution, Romantic Imagination, Unification of Italy and Germany, Visualizing the Nation.' },
      { name: 'Nationalism in India (भारत में राष्ट्रवाद)', description: 'First World War, Non-Cooperation Movement, Rowlatt Act, Jallianwala Bagh, Salt March & Civil Disobedience, Sense of Collective Belonging.' },
      { name: 'Resources and Development (संसाधन एवं विकास)', description: 'Types of Resources, Resource Planning in India, Land Utilization, Soil as a Resource, Soil Erosion & Conservation.' },
      { name: 'Agriculture & Water Resources (कृषि एवं जल संसाधन)', description: 'Cropping Pattern (Rabi, Kharif, Zaid), Major Crops: Rice, Wheat, Millets, Multipurpose River Projects, Rainwater Harvesting.' },
      { name: 'Minerals and Energy Resources (खनिज तथा ऊर्जा संसाधन)', description: 'Occurrence of Minerals, Ferrous and Non-Ferrous, Conventional & Non-Conventional Energy: Solar, Wind, Biogas, Nuclear.' },
      { name: 'Power Sharing & Federalism (सत्ता की साझेदारी एवं संघवाद)', description: 'Case Studies of Belgium and Sri Lanka, Majoritarianism, Forms of Power Sharing, Features of Federalism, Decentralization in India.' },
      { name: 'Gender, Religion and Caste (लैंगिक, धर्म और जाति मसले)', description: 'Gender & Politics, Women Political Representation, Religion, Communalism & Politics, Caste in Politics.' },
      { name: 'Development & Sectors of Indian Economy (विकास एवं भारतीय अर्थव्यवस्था के क्षेत्रक)', description: 'National Income, Per Capita Income, HDI, Primary, Secondary & Tertiary Sectors, Organized vs Unorganized, Public vs Private.' },
      { name: 'Money and Credit (मुद्रा और साख)', description: 'Barter System, Modern Forms of Money, Loan Activities of Banks, Formal and Informal Credit in India, Self-Help Groups (SHGs).' },
      { name: 'Globalization and Consumer Rights (वैश्वीकरण एवं उपभोक्ता अधिकार)', description: 'MNC Operations, Foreign Trade, Factors Enabling Globalization (IT & Transport), WTO, Consumer Rights and Duties.' }
    ]
  },
  {
    name: 'English Language & Literature',
    slug: 'english-language-literature-class-10',
    icon: 'BookOpen',
    description: 'First Flight, Footprints Without Feet, Reading Comprehension, Analytical Paragraph, Formal Letter, Grammar (Tenses, Modals, Subject-Verb Concord, Reported Speech).',
    chapters: [
      { name: 'Reading Comprehension (Discursive & Case-based)', description: 'Unseen Passages, Vocabulary in Context, Inference, Analysis, Factual & Literary Passages.' },
      { name: 'Creative Writing: Formal Letter & Analytical Paragraph', description: 'Letter to Editor, Complaint Letter, Order Placement, Inquiry, Data/Chart Analysis Paragraph.' },
      { name: 'Applied English Grammar', description: 'Tenses, Modals, Subject-Verb Concord, Reported Speech (Commands, Requests, Statements, Questions).' },
      { name: 'First Flight: Prose & Poetry Masterpieces', description: 'A Letter to God, Nelson Mandela: Long Walk to Freedom, Two Stories about Flying, From the Diary of Anne Frank, Dust of Snow, Fire and Ice, A Tiger in the Zoo.' },
      { name: 'Footprints without Feet: Supplementary Reader', description: 'A Triumph of Surgery, The Thief’s Story, The Midnight Visitor, A Question of Trust, Footprints without Feet, The Making of a Scientist, The Necklace.' }
    ]
  },
  {
    name: 'Hindi (हिंदी - व्याकरण, साहित्य एवं निबंध)',
    slug: 'hindi-class-10',
    icon: 'BookText',
    description: 'क्षितिज / गोधूलि, कृतिका / वर्णिका, अपठित गद्यांश-पद्यांश, रचना के आधार पर वाक्य भेद, वाच्य, पद-परिचय, रस, औपचारिक पत्र, अनुच्छेद लेखन.',
    chapters: [
      { name: 'अपठित बोध (गद्यांश एवं काव्यांश)', description: 'गंभीर अपठित गद्यांश व काव्यांश पर आधारित अर्थग्रहण, शीर्षक चयन और व्याकरणिक प्रश्न.' },
      { name: 'व्यावहारिक हिंदी व्याकरण', description: 'रचना के आधार पर वाक्य रूपांतरण (सरल, संयुक्त, मिश्र), वाच्य परिवर्तन (कर्तृवाच्य, कर्मवाच्य, भाववाच्य), पद-परिचय, रस सिद्धांत ও भेद.' },
      { name: 'पाठ्यपुस्तक: गद्य खंड (क्षितिज / गोधूलि)', description: 'नेताजी का चश्मा, बालगोबिन भगत, लखनवी अंदाज, एक कहानी यह भी, श्रम विभाजन और जाति प्रथा, भारत से हम क्या सीखें.' },
      { name: 'पाठ्यपुस्तक: काव्य खंड (क्षितिज / गोधूलि)', description: 'पद (सूरदास), राम-लक्ष्मण-परशुराम संवाद, उत्साह ও अट नहीं रही है, यह दंतुरित मुसकान, राम नाम बिनु बिरथे जगि जनमा.' },
      { name: 'पूरक पाठ्यपुस्तक (कृतिका / वर्णिका)', description: 'माता का आँचल, जॉर्ज पंचम की नाक, साना-साना हाथ जोड़ि, दही वाली मंगम्मा, ढहते विश्वास.' },
      { name: 'रचनात्मक लेखन (अनुच्छेद, पत्र, संवाद व विज्ञापन)', description: 'समसामयिक विषयों पर 120 शब्दों में अनुच्छेद लेखन, औपचारिक व अनौपचारिक पत्र, ई-मेल लेखन, स्ववृत्त लेखन.' }
    ]
  },
  {
    name: 'Sanskrit (संस्कृत - शेमुषी / पीयूषम्)',
    slug: 'sanskrit-class-10',
    icon: 'Feather',
    description: 'शेमुषी / पीयूषम्, अपठित अवबोधनम्, पत्रलेखनम्, चित्रवर्णनम्, सन्धि, समास, प्रत्यय, वाच्य, अव्यय, समय-लेखनम्.',
    chapters: [
      { name: 'अपठित-अवबोधनम् एवं रचनात्मक-कार्यम्', description: 'एकपदेन/पूर्णवाक्येन उत्तरम्, औपचारिक/अनौपचारिक पत्रलेखनम्, चित्रवर्णनम् अथवा अनुच्छेदलेखनम्, हिन्दीवाक्यानां संस्कृते अनुवादः.' },
      { name: 'अनुप्रयुक्त-व्याकरणम् (सन्धि, समास, प्रत्यय)', description: 'व्यञ्जन एवं विसर्ग सन्धि, तत्पुरुष, कर्मधारय, द्विगु, द्वन्द्व समास, क्त, क्तवतु, शतृ, शानच्, तव्यत्, अनीयर्, मतुप् प्रत्ययाः.' },
      { name: 'पाठ्यपुस्तक: शेमुषी / पीयूषम् (गद्य-पद्य-नाट्यांश)', description: 'शुचिपर्यावरणम्, बुद्धिर्बलवती सदा, शिशुलालनम्, जननी तुल्यवत्सला, सुभाषितानि, सौहार्दं प्रकृतेः शोभा, विचित्रः साक्षी, सूक्तयः.' }
    ]
  },
  // Senior Secondary Subjects
  {
    name: 'Physics (भौतिक विज्ञान - Class 11/12)',
    slug: 'physics-senior-secondary',
    icon: 'Zap',
    description: 'Electrostatics, Current Electricity, Magnetism, Optics, Modern Physics, Mechanics, Thermodynamics.',
    chapters: [
      { name: 'Electrostatics & Electric Potential', description: 'Coulomb Law, Electric Field, Gauss Law, Electric Potential, Capacitors in Series/Parallel.' },
      { name: 'Current Electricity', description: 'Drift Velocity, Ohm Law, Kirchhoff Laws, Wheatstone Bridge, Potentiometer.' },
      { name: 'Magnetic Effects of Current & Magnetism', description: 'Biot-Savart Law, Ampere Circuital Law, Moving Coil Galvanometer, Earth Magnetism.' },
      { name: 'Optics (Ray & Wave Optics)', description: 'Reflection, Refraction, Total Internal Reflection, Lens Maker Formula, Wavefronts, Huygens Principle, Interference, Diffraction.' }
    ]
  },
  {
    name: 'Chemistry (रसायन विज्ञान - Class 11/12)',
    slug: 'chemistry-senior-secondary',
    icon: 'FlaskConical',
    description: 'Physical Chemistry (Solutions, Electrochemistry, Kinetics), Organic Chemistry (Haloalkanes, Alcohols, Aldehydes), Inorganic (Coordination, d & f Block).',
    chapters: [
      { name: 'Solutions & Electrochemistry', description: 'Raoult Law, Colligative Properties, Nernst Equation, Conductivity, Kohlrausch Law.' },
      { name: 'Chemical Kinetics', description: 'Rate of Reaction, Order and Molecularity, Integrated Rate Equations, Half-Life, Arrhenius Equation.' },
      { name: 'Organic Chemistry: Haloalkanes, Alcohols & Carbonyls', description: 'SN1/SN2 Mechanisms, Preparation & Reactions of Alcohols, Phenols, Aldehydes, Ketones, Carboxylic Acids.' }
    ]
  },
  {
    name: 'Biology (जीव विज्ञान - Class 11/12)',
    slug: 'biology-senior-secondary',
    icon: 'Dna',
    description: 'Reproduction in Organisms, Genetics & Molecular Biology, Biotechnology & Ecology.',
    chapters: [
      { name: 'Reproduction (Human & Flowering Plants)', description: 'Pollination, Double Fertilization, Spermatogenesis, Oogenesis, Menstrual Cycle, Reproductive Health.' },
      { name: 'Genetics and Evolution', description: 'Mendelian Genetics, Chromosomal Theory, DNA as Genetic Material, Central Dogma, Transcription, Translation.' },
      { name: 'Biotechnology & Ecology', description: 'Recombinant DNA Technology, PCR, Gel Electrophoresis, Ecosystems, Biodiversity Conservation.' }
    ]
  },
  {
    name: 'Accountancy & Financial Management',
    slug: 'accountancy-senior-secondary',
    icon: 'Coins',
    description: 'Accounting for Partnership Firms, Companies, Share Capital, Debentures, Cash Flow Statement.',
    chapters: [
      { name: 'Partnership Accounts: Admission, Retirement & Dissolution', description: 'Profit & Loss Appropriation, Goodwill Valuation, Revaluation Account, Partner Capital.' },
      { name: 'Company Accounts: Issue of Shares & Debentures', description: 'Forfeiture & Reissue of Shares, Pro-rata Allotment, Issue of Debentures as Collateral.' },
      { name: 'Analysis of Financial Statements & Cash Flow Statement', description: 'Ratio Analysis (Liquidity, Solvency, Turnover, Profitability), Cash Flow from Operating, Investing & Financing.' }
    ]
  }
];

const createdSubjectsMap = new Map();

for (const sDef of schoolSubjectsDef) {
  let sub = await Subject.findOne({ slug: sDef.slug });
  if (!sub) {
    sub = await Subject.create({
      name: sDef.name,
      slug: sDef.slug,
      icon: sDef.icon,
      description: sDef.description,
      isActive: true,
      sortOrder: 1
    });
    console.log(` Created Subject: ${sub.name} (${sub._id})`);
  } else {
    console.log(` Existing Subject: ${sub.name} (${sub._id})`);
  }
  createdSubjectsMap.set(sDef.slug, sub);

  // Ensure chapters exist
  for (let i = 0; i < sDef.chapters.length; i++) {
    const chDef = sDef.chapters[i];
    const chSlug = `${sDef.slug}-ch-${i + 1}`;
    let ch = await Chapter.findOne({ subjectId: sub._id, name: chDef.name });
    if (!ch) {
      ch = await Chapter.create({
        name: chDef.name,
        slug: chSlug,
        subjectId: sub._id,
        description: chDef.description,
        order: i + 1,
        isActive: true
      });
    }
  }
}

console.log('\n--- 2. CREATING / ENSURING REAL BOARD & SCHOOL EXAMS IN MONGODB ---');

const rootSchoolCat = await Category.findOne({ slug: 'school-board-exams' }) || await Category.findOne({ slug: 'school' });
const class10Cat = await Category.findOne({ slug: 'class-10th-matric' });
const class12Cat = await Category.findOne({ slug: 'class-12th-inter' });
const cbse10Cat = await Category.findOne({ slug: 'class-10th-matric-cbse-board' });
const bseb10Cat = await Category.findOne({ slug: 'class-10th-matric-bihar-board-bseb-' });
const upmsp10Cat = await Category.findOne({ slug: 'class-10th-matric-up-board-upmsp-' });
const icse10Cat = await Category.findOne({ slug: 'class-10th-matric-icse-board' });

const cbse10Group = await PreparationGroup.findOne({ slug: 'cbse-class-10' });
const cbse12Group = await PreparationGroup.findOne({ slug: 'cbse-class-12' });
const stateBoardsGroup = await PreparationGroup.findOne({ slug: 'state-boards' });

const mathSub = createdSubjectsMap.get('mathematics-class-10')._id;
const sciSub = createdSubjectsMap.get('science-class-10')._id;
const sstSub = createdSubjectsMap.get('social-science-class-10')._id;
const engSub = createdSubjectsMap.get('english-language-literature-class-10')._id;
const hinSub = createdSubjectsMap.get('hindi-class-10')._id;
const sktSub = createdSubjectsMap.get('sanskrit-class-10')._id;

const phySub = createdSubjectsMap.get('physics-senior-secondary')._id;
const chemSub = createdSubjectsMap.get('chemistry-senior-secondary')._id;
const bioSub = createdSubjectsMap.get('biology-senior-secondary')._id;
const accSub = createdSubjectsMap.get('accountancy-senior-secondary')._id;

const standardBoardModules = {
  practice: { enabled: true },
  topicPractice: { enabled: true },
  chapterTests: { enabled: true },
  subjectTests: { enabled: true },
  mockTests: { enabled: true },
  testSeries: { enabled: true },
  notes: { enabled: true },
  syllabus: { enabled: true },
  pyq: { enabled: true },
  liveTests: { enabled: false },
  analytics: { enabled: true }
};

const boardExamsDef = [
  {
    name: 'CBSE Class 10th Board Exam',
    slug: 'cbse-class-10-board',
    conductingBody: 'Central Board of Secondary Education (CBSE)',
    groupId: cbse10Group?._id || null,
    categoryIds: [rootSchoolCat?._id, class10Cat?._id, cbse10Cat?._id].filter(Boolean),
    subjectIds: [mathSub, sciSub, sstSub, engSub, hinSub],
    duration: 180, // 3 Hours
    totalMarks: 80, // 80 Theory + 20 Internal
    positiveMarks: 1,
    negativeMarks: 0, // No negative marking in CBSE Board
    eligibility: 'Class 10th CBSE Registered Candidates',
    examPattern: '180 Minutes (3 Hours) Standard CBSE Board Theory Exam. Sections: Section A (20 MCQs x 1 Mark), Section B (Very Short Answer x 2 Marks), Section C (Short Answer x 3 Marks), Section D (Long Answer x 5 Marks), Section E (Case-Based Integrated Units x 4 Marks). Zero Negative Marking (0.00).',
    syllabus: 'Full NCERT Curriculum: Mathematics, Science (Physics/Chemistry/Biology), Social Science (History, Geography, Political Science, Economics), English Language & Literature, Hindi Course A/B.',
    description: 'Official CBSE Class 10th Board Examination: Full-length 3-hour sample papers, chapter-by-chapter NCERT weightage, and marking scheme solutions.'
  },
  {
    name: 'Bihar Board Class 10th (BSEB Matric)',
    slug: 'bihar-board-class-10-matric',
    conductingBody: 'Bihar School Examination Board (BSEB Patna)',
    groupId: stateBoardsGroup?._id || null,
    categoryIds: [rootSchoolCat?._id, class10Cat?._id, bseb10Cat?._id].filter(Boolean),
    subjectIds: [mathSub, sciSub, sstSub, hinSub, sktSub, engSub],
    duration: 195, // 3 Hours 15 Minutes
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'BSEB Class 10th Enrolled Matric Candidates',
    examPattern: '195 Minutes (3 Hours 15 Mins). Section A: 100 Objective MCQs (Candidates attempt any 50 on OMR sheet, 1 mark each). Section B: Non-Objective Subjective Short Answer (2 marks) & Long Answer (5 marks) questions. 100% Bilingual (Hindi & English). No negative marking.',
    syllabus: 'BSEB Bihar State Curriculum: गणित, विज्ञान (भौतिकी, रसायनशास्त्र, जीवविज्ञान), सामाजिक विज्ञान (इतिहास, भूगोल, राजनीतिशास्त्र, अर्थशास्त्र), मातृभाषा हिंदी (गोधूलि एवं वर्णिका), द्वितीय भाषा संस्कृत (पीयूषम्) एवं अंग्रेजी.',
    description: 'Bihar Board Class 10th Matriculation Model Papers: 50% OMR Objective Practice & 50% Subjective step-by-step solutions with previous 10-year question trends.'
  },
  {
    name: 'UP Board Class 10th (UPMSP High School)',
    slug: 'up-board-class-10-high-school',
    conductingBody: 'Uttar Pradesh Madhyamik Shiksha Parishad (UPMSP Prayagraj)',
    groupId: stateBoardsGroup?._id || null,
    categoryIds: [rootSchoolCat?._id, class10Cat?._id, upmsp10Cat?._id].filter(Boolean),
    subjectIds: [mathSub, sciSub, sstSub, hinSub, engSub, sktSub],
    duration: 195,
    totalMarks: 70, // 70 Theory + 30 Project
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'UPMSP Class 10th High School Candidates',
    examPattern: '195 Minutes (3 Hours 15 Mins). Part 1: 20 Objective MCQs to be answered on OMR sheet (20 Marks). Part 2: Descriptive Descriptive Questions (50 Marks). Total Theory Marks = 70. Practical / Internal Assessment = 30 Marks. No negative marking.',
    syllabus: 'UPMSP High School NCERT Syllabus: गणित, विज्ञान, सामाजिक विज्ञान, सामान्य हिंदी, अंग्रेजी, संस्कृत. सम्पूर्ण अध्यायवार ब्लूप्रिंट एवं मॉडल पेपर.',
    description: 'UP Board High School Class 10th Exam Preparation: 20 OMR MCQs + 50 Subjective questions according to exact UPMSP Prayagraj notification blueprint.'
  },
  {
    name: 'ICSE Board Class 10th',
    slug: 'icse-board-class-10',
    conductingBody: 'Council for the Indian School Certificate Examinations (CISCE)',
    groupId: stateBoardsGroup?._id || null,
    categoryIds: [rootSchoolCat?._id, class10Cat?._id, icse10Cat?._id].filter(Boolean),
    subjectIds: [mathSub, sciSub, sstSub, engSub, hinSub],
    duration: 150, // 2.5 Hours
    totalMarks: 80,
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'CISCE Registered Class 10 Candidates',
    examPattern: '150 Minutes (2.5 Hours). Section I: Compulsory short answer questions covering entire syllabus. Section II: Candidates attempt choice-based long structured analytical questions. Zero negative marking.',
    syllabus: 'CISCE ICSE Class 10 Syllabus: Mathematics, Physics, Chemistry, Biology, History & Civics, Geography, English Language & Literature, Hindi.',
    description: 'ICSE Class 10th Sample Papers & Specimen Question Series with high-yield concepts and step-marking schemes.'
  },
  {
    name: 'CBSE Class 12th Board Exam (Science/Commerce/Arts)',
    slug: 'cbse-class-12-board',
    conductingBody: 'Central Board of Secondary Education (CBSE)',
    groupId: cbse12Group?._id || null,
    categoryIds: [rootSchoolCat?._id, class12Cat?._id].filter(Boolean),
    subjectIds: [phySub, chemSub, mathSub, bioSub, accSub, engSub],
    duration: 180,
    totalMarks: 70, // 70 Theory + 30 Practical
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'Class 12th Senior Secondary Candidates',
    examPattern: '180 Minutes (3 Hours). Section A (MCQs / Assertion-Reason x 1 Mark), Section B (Short Answer I x 2 Marks), Section C (Short Answer II x 3 Marks), Section D (Case-Study Based x 4 Marks), Section E (Long Answer x 5 Marks). No negative marking.',
    syllabus: 'CBSE Senior Secondary Core Curriculum: Physics, Chemistry, Mathematics, Biology, Accountancy, English Core.',
    description: 'Official CBSE Class 12th Senior Board Examination: Stream-wise Physics, Chemistry, Mathematics, Biology & Commerce model papers with step-by-step marking rubrics.'
  },
  {
    name: 'Bihar Board Class 12th (BSEB Inter)',
    slug: 'bihar-board-class-12-inter',
    conductingBody: 'Bihar School Examination Board (BSEB Patna)',
    groupId: stateBoardsGroup?._id || null,
    categoryIds: [rootSchoolCat?._id, class12Cat?._id].filter(Boolean),
    subjectIds: [phySub, chemSub, mathSub, bioSub, accSub, hinSub, engSub],
    duration: 195,
    totalMarks: 70, // 70 Theory for practical subjects, 100 for non-practical
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'BSEB Intermediate Class 12th Candidates',
    examPattern: '195 Minutes (3 Hours 15 Mins). Section A: 70 Objective MCQs (Candidates answer any 35 on OMR, 1 mark each). Section B: 20 Short Answer questions (Answer any 10, 2 marks each) + 6 Long Answer questions (Answer any 3, 5 marks each). Total Theory = 70 Marks. No negative marking.',
    syllabus: 'BSEB Intermediate Syllabus (Science & Commerce): भौतिकी, रसायनशास्त्र, गणित, जीवविज्ञान, लेखाशास्त्र, राष्ट्रभाषा हिंदी, अंग्रेजी.',
    description: 'Bihar Board Class 12th Intermediate Official Sample Papers: 50% OMR Objective + 50% Subjective model tests strictly adhering to BSEB Patna pattern.'
  },
  {
    name: 'UP Board Class 12th (UPMSP Intermediate)',
    slug: 'up-board-class-12-intermediate',
    conductingBody: 'Uttar Pradesh Madhyamik Shiksha Parishad (UPMSP Prayagraj)',
    groupId: stateBoardsGroup?._id || null,
    categoryIds: [rootSchoolCat?._id, class12Cat?._id].filter(Boolean),
    subjectIds: [phySub, chemSub, mathSub, bioSub, accSub, hinSub, engSub],
    duration: 195,
    totalMarks: 70,
    positiveMarks: 1,
    negativeMarks: 0,
    eligibility: 'UPMSP Intermediate Class 12th Candidates',
    examPattern: '195 Minutes (3 Hours 15 Mins). Comprehensive 70 Marks Theory + 30 Marks Practical / Project Examination. Objective, Very Short, Short, and Detailed Explanatory Numerical and Derivation Questions. Zero negative marking.',
    syllabus: 'UPMSP Intermediate Syllabus: भौतिकी, रसायन, गणित, जीवविज्ञान, सामान्य हिंदी, अंग्रेजी.',
    description: 'UP Board Intermediate Class 12th Board Examination: Full-length theoretical models, derivations, numerical sets, and previous 10-year question series.'
  }
];

for (const eDef of boardExamsDef) {
  let ex = await Exam.findOne({ slug: eDef.slug });
  if (!ex) {
    ex = await Exam.create({
      name: eDef.name,
      slug: eDef.slug,
      conductingBody: eDef.conductingBody,
      groupId: eDef.groupId,
      categoryIds: eDef.categoryIds,
      subjectIds: eDef.subjectIds,
      duration: eDef.duration,
      totalMarks: eDef.totalMarks,
      positiveMarks: eDef.positiveMarks,
      negativeMarks: eDef.negativeMarks,
      eligibility: eDef.eligibility,
      examPattern: eDef.examPattern,
      syllabus: eDef.syllabus,
      description: eDef.description,
      enabledModules: standardBoardModules,
      status: 'published'
    });
    console.log(` Created Exam: ${ex.name} (${ex._id}) with ${ex.subjectIds.length} subjects`);
  } else {
    ex.subjectIds = eDef.subjectIds;
    ex.groupId = eDef.groupId || ex.groupId;
    ex.categoryIds = eDef.categoryIds.length > 0 ? eDef.categoryIds : ex.categoryIds;
    ex.examPattern = eDef.examPattern;
    ex.syllabus = eDef.syllabus;
    ex.eligibility = eDef.eligibility;
    ex.enabledModules = standardBoardModules;
    await ex.save();
    console.log(` Updated Exam: ${ex.name} (${ex._id}) with ${ex.subjectIds.length} subjects`);
  }
}

// Also update the existing Class 9th exam
const class9Exam = await Exam.findOne({ slug: 'class-9th-cbse-state-board-foundations' });
if (class9Exam) {
  class9Exam.subjectIds = [mathSub, sciSub, sstSub, engSub, hinSub];
  class9Exam.duration = 180;
  class9Exam.totalMarks = 80;
  class9Exam.positiveMarks = 1;
  class9Exam.negativeMarks = 0;
  class9Exam.eligibility = 'Class 9th Enrolled Students';
  class9Exam.examPattern = '180 Minutes (3 Hours). Comprehensive NCERT Foundation Pattern. Zero negative marking.';
  class9Exam.syllabus = 'Class 9th NCERT Mathematics, Science, Social Science, English, Hindi.';
  class9Exam.enabledModules = standardBoardModules;
  await class9Exam.save();
  console.log(` Updated Class 9th Exam with 5 core subjects: ${class9Exam._id}`);
}

console.log('\n--- SEEDING COMPLETED SUCCESSFULLY ---');
process.exit(0);
