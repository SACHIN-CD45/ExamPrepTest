import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  Trophy, 
  ShieldCheck, 
  Zap, 
  Building2, 
  GraduationCap, 
  FileText, 
  HelpCircle, 
  Play, 
  Sparkles, 
  Target, 
  Award,
  ChevronRight,
  Flame,
  Layers,
  Check,
  AlertCircle
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { downloadSyllabusPDF } from '../../../lib/pdfExport';
import { isGoalMatch, getExamEligibility } from '../../../lib/goalEngine';
import { Download } from 'lucide-react';
import { SeoHead } from '../../../components/seo/SeoHead';

// Comprehensive subject chapter bank for deep CBT & Board Examination blueprint
export const SUBJECT_CHAPTER_BANK: Record<string, { highYieldTopics: string[]; chapters: { name: string; weightage: string; description: string }[] }> = {
  'mathematics': {
    highYieldTopics: ['त्रिकोणमिति (Trigonometry)', 'द्विघात समीकरण (Quadratic Equations)', 'समांतर श्रेढ़ी (AP)', 'पृष्ठीय क्षेत्रफल व आयतन', 'सांख्यिकी एवं प्रायिकता'],
    chapters: [
      { name: 'वास्तविक संख्याएँ (Real Numbers)', weightage: '5-8 अंक', description: 'यूक्लिड विभाजन प्रमेयिका, अंकगणित की आधारभूत प्रमेय, अपरिमेय संख्याओं का पुनर्भ्रमण, दशमलव प्रसार।' },
      { name: 'बहुपद (Polynomials)', weightage: '4-6 अंक', description: 'बहुपद के शून्यकों का ज्यामितीय अर्थ, शून्यकों और गुणांकों में संबंध, विभाजन एल्गोरिद्म।' },
      { name: 'दो चर वाले रैखिक समीकरण युग्म (Linear Equations)', weightage: '6-8 अंक', description: 'ग्राफ़ीय विधि, प्रतिस्थापन, विलोपन एवं वज्र-गुणन विधि, अनुप्रयोगात्मक प्रश्न।' },
      { name: 'द्विघात समीकरण (Quadratic Equations)', weightage: '6-8 अंक', description: 'गुणनखंडन विधि, पूर्ण वर्ग बनाने की विधि, द्विघाती सूत्र (विविक्तकर D = b²-4ac)।' },
      { name: 'समांतर श्रेढ़ियाँ (Arithmetic Progressions)', weightage: '5-7 अंक', description: 'AP का n-वाँ पद, प्रथम n पदों का योग, व्यावहारिक अनुप्रयोग।' },
      { name: 'त्रिभुज (Triangles)', weightage: '7-10 अंक', description: 'थेल्स प्रमेय (BPT), समरूप त्रिभुजों की कसौटियाँ (AAA, SSS, SAS), क्षेत्रफलों का अनुपात, पाइथागोरस प्रमेय।' },
      { name: 'निर्देशांक ज्यामिति (Coordinate Geometry)', weightage: '5-7 अंक', description: 'दूरी सूत्र, विभाजन सूत्र, त्रिभुज का क्षेत्रफल।' },
      { name: 'त्रिकोणमिति का परिचय एवं अनुप्रयोग (Trigonometry)', weightage: '10-15 अंक', description: 'त्रिकोणमितीय अनुपात, विशिष्ट कोणों के मान (0°, 30°, 45°, 60°, 90°), सर्वसमिकाएँ, ऊँचाई और दूरी।' },
      { name: 'वृत्त एवं रचनाएँ (Circles & Constructions)', weightage: '6-8 अंक', description: 'स्पर्श रेखा की प्रमेय, स्पर्श रेखाओं की रचना, वृत्त खंड एवं त्रिज्यखंड का क्षेत्रफल।' },
      { name: 'पृष्ठीय क्षेत्रफल और आयतन (Surface Areas & Volumes)', weightage: '6-8 अंक', description: 'ठोसों के संयोजन का आयतन व पृष्ठीय क्षेत्रफल, एक ठोस का दूसरे में रूपांतरण, शंकु का छिन्नक।' },
      { name: 'सांख्यिकी एवं प्रायिकता (Statistics & Probability)', weightage: '8-10 अंक', description: 'माध्य, माध्यक और बहुलक (प्रत्यक्ष, कल्पित माध्य विधि), तोरण (ओजाइव), प्रायिकता के मूल सिद्धांत।' }
    ]
  },
  'science': {
    highYieldTopics: ['प्रकाश परावर्तन व अपवर्तन', 'मानव नेत्र व रंगबिरंगा संसार', 'विद्युत व चुंबकीय प्रभाव', 'अम्ल क्षार व लवण', 'जैव प्रक्रम व जनन'],
    chapters: [
      { name: 'रासायनिक अभिक्रियाएँ एवं समीकरण (Chemical Reactions)', weightage: '5-7 अंक', description: 'समीकरण संतुलन, संयोजन, वियोजन, विस्थापन, उपचयन-अपचयन (Redox), संक्षारण एवं विकृतगंधिता।' },
      { name: 'अम्ल, क्षारक एवं लवण (Acids, Bases & Salts)', weightage: '6-8 अंक', description: 'pH पैमाना, विरंजक चूर्ण, बेकिंग सोडा, धावन सोडा, प्लास्टर ऑफ पेरिस का निर्माण व उपयोग।' },
      { name: 'धातु एवं अधातु (Metals & Non-metals)', weightage: '5-7 अंक', description: 'भौतिक व रासायनिक गुणधर्म, सक्रियता श्रेणी, धातुकर्म (भर्जन व निस्तापन), संक्षारण से सुरक्षा।' },
      { name: 'कार्बन एवं उसके यौगिक (Carbon & its Compounds)', weightage: '6-8 अंक', description: 'सहसंयोजी आबंधन, समजातीय श्रेणी, IUPAC नामकरण, एथेनॉल और एथेनॉइक अम्ल, साबुन एवं अपमार्जक।' },
      { name: 'जैव प्रक्रम (Life Processes)', weightage: '8-10 अंक', description: 'पोषण (स्वपोषी व विषमपोषी), श्वसन, वहन तंत्र (मानव हृदय), उत्सर्जन (वृक्क व नेफ्रॉन की संरचना)।' },
      { name: 'नियंत्रण एवं समन्वय (Control & Coordination)', weightage: '5-7 अंक', description: 'तंत्रिका कोशिका, प्रतिवर्ती क्रिया, मानव मस्तिष्क, पादप हार्मोन, अंतःस्रावी ग्रंथियाँ।' },
      { name: 'जीव जनन कैसे करते हैं एवं आनुवंशिकता (Reproduction & Heredity)', weightage: '7-9 अंक', description: 'अलैंगिक व लैंगिक जनन, पुष्प की संरचना, मानव जनन तंत्र, मेंडल के आनुवंशिकता नियम, लिंग निर्धारण।' },
      { name: 'प्रकाश - परावर्तन तथा अपवर्तन (Light Reflection & Refraction)', weightage: '8-10 अंक', description: 'गोलीय दर्पण, किरण आरेख, दर्पण व लेंस सूत्र, आवर्धन, लेंस की क्षमता।' },
      { name: 'मानव नेत्र तथा रंगबिरंगा संसार (Human Eye)', weightage: '4-6 अंक', description: 'दृष्टि दोष (निकट, दूर, जरा-दृष्टि) व निवारण, प्रिज्म से अपवर्तन, वर्ण विक्षेपण, वायुमंडलीय अपवर्तन, प्रकीर्णन।' },
      { name: 'विद्युत एवं इसके चुंबकीय प्रभाव (Electricity & Magnetism)', weightage: '8-11 अंक', description: 'ओम का नियम, प्रतिरोधों का श्रेणी व समांतर क्रम, विद्युत शक्ति, चुंबकीय क्षेत्र रेखाएँ, फ्लेमिंग के नियम, मोटर व जनित्र।' },
      { name: 'हमारा पर्यावरण (Our Environment)', weightage: '3-5 अंक', description: 'पारितंत्र, आहार श्रृंखला व जाल, ओजोन परत का क्षय, कचरा प्रबंधन।' }
    ]
  },
  'social science': {
    highYieldTopics: ['यूरोप एवं भारत में राष्ट्रवाद', 'संसाधन एवं कृषि', 'सत्ता की साझेदारी व संघवाद', 'मुद्रा और साख'],
    chapters: [
      { name: 'इतिहास: यूरोप एवं भारत में राष्ट्रवाद', weightage: '12-15 अंक', description: 'फ्रांसीसी क्रांति, इटली व जर्मनी एकीकरण, भारत में असहयोग व सविनय अवज्ञा आंदोलन, औद्योगीकरण युग।' },
      { name: 'भूगोल: संसाधन, वन, जल, कृषि एवं खनिज', weightage: '15-18 अंक', description: 'मृदा के प्रकार, जल संकट, बहुउद्देशीय परियोजनाएं, प्रमुख फसलें (चावल, गेहूं, नकदी फसलें), खनिज संसाधन, मानचित्र कार्य।' },
      { name: 'राजनीति विज्ञान: लोकतंत्र, सत्ता की साझेदारी एवं संघवाद', weightage: '12-15 अंक', description: 'बेल्जियम व श्रीलंका मॉडल, भारतीय संघवाद, केंद्र-राज्य संबंध, राजनीतिक दल, लोकतंत्र के परिणाम।' },
      { name: 'अर्थशास्त्र: विकास, मुद्रा, साख एवं वैश्वीकरण', weightage: '12-15 अंक', description: 'राष्ट्रीय आय, औपचारिक व अनौपचारिक साख, स्वयं सहायता समूह (SHG), बहुराष्ट्रीय कंपनियाँ, उपभोक्ता अधिकार।' },
      { name: 'आपदा प्रबंधन: प्राकृतिक एवं मानवजनित आपदाएं', weightage: '6-8 अंक', description: 'बाढ़, सूखा, भूकंप, सुनामी के कारण व पूर्व तैयारी, संचार व्यवस्था।' }
    ]
  },
  'hindi': {
    highYieldTopics: ['अपठित गद्यांश', 'व्याकरण (संधि, समास, कारक)', 'निबंध एवं पत्र लेखन', 'गोधूलि एवं वर्णिका'],
    chapters: [
      { name: 'गद्य खण्ड (गोधूलि)', weightage: '15-20 अंक', description: 'श्रम विभाजन और जाति प्रथा, विष के दांत, भारत से हम क्या सीखें, नाखून क्यों बढ़ते हैं, नागरी लिपि, बहादुर, परंपरा का मूल्यांकन।' },
      { name: 'काव्य खण्ड (गोधूलि)', weightage: '15-20 अंक', description: 'राम नाम बिनु बिरथे जगि जनमा, प्रेम अयनि श्री राधिका, अति सूधो सनेह को मारग है, स्वदेशी, भारतमाता, जनतंत्र का जन्म।' },
      { name: 'वर्णिका (पूरक पाठ्यपुस्तक)', weightage: '10-12 अंक', description: 'दही वाली मंगम्मा, ढहते विश्वास, माँ, नगर, धरती कब तक घूमेगी।' },
      { name: 'हिंदी व्याकरण एवं भाषा बोध', weightage: '20-25 अंक', description: 'वर्ण विचार, स्वर-व्यंजन संधि, समास (तत्पुरुष, कर्मधारय, द्वंद्व, द्विगु, बहुव्रीहि), उपसर्ग-प्रत्यय, कारक, पर्यायवाची, विलोम, मुहावरे।' },
      { name: 'रचनात्मक लेखन (निबंध, पत्र व संवाद)', weightage: '15-20 अंक', description: 'समसामयिक एवं सामाजिक विषयों पर निबंध (250-300 शब्द), औपचारिक/अनौपचारिक पत्र, संवाद लेखन।' }
    ]
  },
  'sanskrit': {
    highYieldTopics: ['संधि एवं समास', 'कारक एवं विभक्ति', 'शब्द रूप व धातु रूप', 'पीयूषम् पाठ्यपुस्तक प्रश्न'],
    chapters: [
      { name: 'पीयूषम् (प्रथम भाग व द्वितीय भाग)', weightage: '30-40 अंक', description: 'मंगलम्, पाटलिपुत्रवैभवम्, अलसकथा, संस्कृतसाहित्ये लेखिकाः, भारतमहिमा, भारतीयसंस्काराः, स्वामी दयानन्दः, कर्मवीरकथा, व्याघ्रपथिककथा, कर्णस्य दानवीरता।' },
      { name: 'संस्कृत व्याकरण (संधि, समास व कारक)', weightage: '25-30 अंक', description: 'स्वर संधि, व्यंजन संधि, विसर्ग संधि, अव्ययीभाव, तत्पुरुष, द्वंद्व, कारक विभक्ति नियम, अनुवाद नियम।' },
      { name: 'शब्द रूप एवं धातु रूप', weightage: '15-20 अंक', description: 'बालक, लता, मुनि, फल, नदी, अस्मद्, युष्मद् शब्द रूप; पठ्, गम्, भू, कृ लट्, लङ्, लृट्, लोट्, विधिलिङ् लकार।' },
      { name: 'रचनात्मक कार्य (पत्र, अनुच्छेद व अनुवाद)', weightage: '15-20 अंक', description: 'प्रधानाध्यापक को आवेदन पत्र, संस्कृत में लघु अनुच्छेद (7 वाक्य), हिंदी से संस्कृत में अनुवाद।' }
    ]
  },
  'english': {
    highYieldTopics: ['Reading Comprehension', 'Grammar (Tenses, Modals, Voice)', 'Formal Letter Writing', 'Prose & Poetry'],
    chapters: [
      { name: 'Reading Comprehension (Unseen Passages)', weightage: '15-20 Marks', description: 'Discursive & factual passages, inference questions, contextual vocabulary and synonyms.' },
      { name: 'Literature: Prose & Short Stories', weightage: '25-30 Marks', description: 'The Pace for Living, Me and the Ecology Bit, Gillu, What is Wrong with Indian Films, Acceptance Speech.' },
      { name: 'Literature: Poetry & Themes', weightage: '15-20 Marks', description: 'God Made the Country, Ode on Solitude, Polythene Bag, Thinner Than a Crescent, The Empty Heart.' },
      { name: 'English Grammar in Context', weightage: '15-20 Marks', description: 'Subject-Verb Concord, Tenses, Modals, Active & Passive Voice, Direct & Indirect Speech, Prepositions.' },
      { name: 'Writing Skills (Letter, Notice, Paragraph)', weightage: '15-20 Marks', description: 'Official and formal application letters, notices, descriptive paragraph writing.' }
    ]
  },
  'quantitative aptitude': {
    highYieldTopics: ['Arithmetic (Profit & Loss, SI/CI)', 'Data Interpretation (DI)', 'Time & Work', 'Mensuration 2D/3D'],
    chapters: [
      { name: 'Number System & Simplification', weightage: '3-5 Qs', description: 'BODMAS, Unit Digit, Remainder Theorem, LCM & HCF, Divisibility Rules.' },
      { name: 'Percentage, Ratio & Proportion', weightage: '4-6 Qs', description: 'Basic Fractions to Percent, Income-Expenditure, Partnerships, Mixtures & Alligation.' },
      { name: 'Profit, Loss & Discount', weightage: '3-4 Qs', description: 'Marked Price, Successive Discounts, Dishonest Shopkeeper problems, True Profit calculation.' },
      { name: 'Simple & Compound Interest', weightage: '2-3 Qs', description: 'Difference between CI and SI for 2 & 3 years, Installment questions, Compounded half-yearly.' },
      { name: 'Time, Work & Pipes-Cisterns', weightage: '3-4 Qs', description: 'Efficiency based problems, Alternate days work, Leakage & Inlet/Outlet flow problems.' },
      { name: 'Speed, Time & Distance (Trains & Boats)', weightage: '3-5 Qs', description: 'Relative Speed, Trains crossing poles/platforms, Upstream & Downstream river problems.' },
      { name: 'Mensuration (2D & 3D)', weightage: '2-4 Qs', description: 'Area & Perimeter of Circle, Triangle, Cylinder, Cone, Sphere volume & surface area.' },
      { name: 'Algebra, Geometry & Trigonometry', weightage: '4-6 Qs', description: 'Linear equations, Quadratic roots, Triangle similarity, Circle tangents, Heights & Distances.' },
      { name: 'Data Interpretation (DI Charts)', weightage: '5 Qs', description: 'Bar Graphs, Pie Charts, Line Graphs, Tabular calculation-based sets.' }
    ]
  },
  'general intelligence & reasoning': {
    highYieldTopics: ['Syllogisms (Only a few)', 'Seating Arrangement (Circular & Linear)', 'Coding-Decoding', 'Blood Relations'],
    chapters: [
      { name: 'Analogy & Classification', weightage: '3-4 Qs', description: 'Semantic, Symbolic/Number, Figural analogy, Odd one out classification.' },
      { name: 'Coding-Decoding & Letter Matrix', weightage: '3-5 Qs', description: 'Substitution coding, Shift cipher, Conditional coding, Number-letter mapping.' },
      { name: 'Blood Relations & Direction Sense', weightage: '3-4 Qs', description: 'Coded relations, Family tree diagrams, Angle of turns, Shadow and shortest distance.' },
      { name: 'Syllogisms & Logical Deductions', weightage: '2-4 Qs', description: 'Statements & Conclusions, Either-Or conditions, Possibility cases, Only-a-few type.' },
      { name: 'Seating Arrangement & Floor Puzzles', weightage: '5-8 Qs', description: 'Linear facing North/South, Circular inward/outward facing, Box scheduling puzzles.' },
      { name: 'Series & Missing Numbers', weightage: '3-4 Qs', description: 'Arithmetic progressions, Double difference series, Matrix box missing values.' },
      { name: 'Venn Diagrams & Logical Sequencing', weightage: '2-3 Qs', description: 'Geometric shape intersections, Order and Ranking comparisons, Dictionary order.' },
      { name: 'Non-Verbal & Image Orientation', weightage: '3-5 Qs', description: 'Mirror & Water images, Paper folding/cutting, Embedded figures, Pattern completion.' }
    ]
  },
  'general awareness': {
    highYieldTopics: ['Indian Constitution & Articles', 'Modern Indian History', 'General Science (Biology & Physics)', '12-Month Current Affairs'],
    chapters: [
      { name: 'Indian Polity & Constitution', weightage: '4-6 Qs', description: 'Fundamental Rights, DPSP, President powers, Parliament, Constitutional Amendments, Panchayati Raj.' },
      { name: 'Indian History & National Movement', weightage: '3-5 Qs', description: 'Ancient Harappan sites, Maurya/Gupta dynasty, Mughal administration, 1857 Revolt & Freedom Struggle.' },
      { name: 'Indian & World Geography', weightage: '3-4 Qs', description: 'River systems, Mountain passes, Soil & Monsoons, National Parks, Biosphere reserves.' },
      { name: 'General Science (Physics, Chem, Bio)', weightage: '5-7 Qs', description: 'Human Physiology, Vitamins & Diseases, Chemical reactions, Optics, SI units, Thermodynamics.' },
      { name: 'Indian Economy & Budget', weightage: '2-3 Qs', description: 'Monetary Policy, RBI Repo Rate, GST, Five Year Plans, Union Budget allocation, Census statistics.' },
      { name: 'State Specific GK (Bihar / UP / National)', weightage: '5-10 Qs', description: 'State history, Rivers, Minerals, Government welfare schemes, District administration.' },
      { name: 'Current Affairs & Static GK', weightage: '6-8 Qs', description: 'Awards & Honors, Sports Tournaments, Summits, Defense Exercises, Books & Authors.' }
    ]
  },
  'language comprehension': {
    highYieldTopics: ['Reading Comprehension (RC)', 'Cloze Test', 'मुहावरे एवं संधि (Hindi)', 'Error Spotting (English)'],
    chapters: [
      { name: 'Reading Comprehension (गद्यांश)', weightage: '5-7 Qs', description: 'Direct fact questions, Central theme/tone identification, Vocabulary in context.' },
      { name: 'Error Spotting & Sentence Improvement', weightage: '4-6 Qs', description: 'Subject-verb agreement, Prepositions, Tense consistency, Modifier placement.' },
      { name: 'Cloze Test & Fillers', weightage: '5 Qs', description: 'Contextual vocabulary blanks, Collocations, Phrasal verbs, Conjunctions.' },
      { name: 'Idioms, Phrases & मुहावरे-लोकोक्तियाँ', weightage: '3-4 Qs', description: 'Standard Hindi & English idioms, Proverb meanings with practical examples.' },
      { name: 'Sandhi, Samas & Vyakaran (Hindi)', weightage: '4-6 Qs', description: 'स्वर-व्यंजन संधि, तत्पुरुष/कर्मधारय समास, तद्भव-तत्सम, वर्तनी शुद्धि, पर्यायवाची/विलोम.' },
      { name: 'Synonyms, Antonyms & One Word', weightage: '4-5 Qs', description: 'Root words, High-frequency government exam vocabulary words with antonyms.' }
    ]
  }
};

export const ExamSyllabusScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { requireAuth, targetGoal } = useStore();

  const [customExamId, setCustomExamId] = useState<string | null>(null);
  const [activeSubjectTab, setActiveSubjectTab] = useState<string>('all');

  // Query all exams to resolve targetGoal if no ID is passed
  const { data: allExams = [] } = useQuery({
    queryKey: ['student-all-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  const effectiveId = id || customExamId;

  // Find exam immediately in allExams if already cached
  const cachedExam = allExams.find((e: any) => e._id === effectiveId || e.id === effectiveId || e.slug === effectiveId);

  // Query single exam details from MongoDB if ID is provided
  const { data: serverExam, isLoading } = useQuery({
    queryKey: ['student-exam-syllabus', effectiveId],
    queryFn: () => (effectiveId ? studentApi.getExamById(effectiveId) : null),
    enabled: !!effectiveId && !cachedExam,
    staleTime: 1000 * 60 * 5,
  });

  // Resolve exam: 1. Server/cached exam, 2. Match by targetGoal, 3. Default fallback
  const goalMatchedExam = (!effectiveId && allExams.length > 0)
    ? (allExams.find((e: any) => e._id === targetGoal.examId || e.slug === targetGoal.examId || isGoalMatch(targetGoal, e)) || (targetGoal.examId === 'all' ? allExams[0] : null))
    : null;

  const exam = serverExam || cachedExam || goalMatchedExam || allExams[0] || {
    id: effectiveId || (targetGoal.examId !== 'all' ? targetGoal.examId : 'exam_default'),
    name: targetGoal?.examName || 'Official Examination',
    title: targetGoal?.examName || 'Official Examination',
    conductingBody: targetGoal?.conductingBody || 'Official Board',
    duration: 60,
    totalMarks: 200,
    positiveMarks: 2,
    negativeMarks: 0.50,
    qualification: getExamEligibility({ name: targetGoal?.examName || 'Official Exam' }),
    description: 'Comprehensive CBT syllabus and chapter-by-chapter weightage breakdown strictly adhering to official notification standards.',
    subjectIds: []
  };

  const resolvedExamId = exam._id || exam.id || (targetGoal.examId !== 'all' ? targetGoal.examId : 'all');

  // Query live subjects with chapters & topics from MongoDB (called unconditionally before early returns)
  const { data: dbSubjects = [] } = useQuery({
    queryKey: ['student-syllabus-subjects', resolvedExamId, exam.name || exam.title],
    queryFn: () => (resolvedExamId && resolvedExamId !== 'exam_default' ? studentApi.getSubjectsWithTopics(resolvedExamId, exam.name || exam.title) : []),
    enabled: Boolean(resolvedExamId) && !(isLoading && !cachedExam && !goalMatchedExam && id),
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading && !cachedExam && !goalMatchedExam && id) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-16 text-center animate-fade-in">
        <div className="h-10 w-10 rounded-full border-3 border-brand-500 border-t-transparent animate-spin mx-auto"></div>
        <p className="text-xs font-bold text-slate-500">Loading comprehensive official exam syllabus and chapter blueprints...</p>
      </div>
    );
  }

  const isSchoolOrBoard = /class|matric|board|bseb|cbse|upmsp|icse|10th|12th|school/i.test(exam.name || exam.title || '');

  const activeSubjects = dbSubjects.length > 0 
    ? dbSubjects 
    : (exam.subjectIds && exam.subjectIds.length > 0
        ? exam.subjectIds.map((s: any) => ({
            _id: typeof s === 'object' ? (s._id || s.id) : s,
            name: typeof s === 'object' && s?.name ? s.name : String(s),
            chapters: [],
            directTopics: []
          })).filter((s: any) => Boolean(s.name))
        : (Array.isArray(exam.sections) && exam.sections.length > 0
            ? exam.sections.map((s: any) => ({
                _id: s._id || s.id || s.name,
                name: s.name,
                chapters: [],
                directTopics: []
              }))
            : (isSchoolOrBoard
                ? [
                    { _id: 'sub_math', name: 'Mathematics (गणित)', chapters: [], directTopics: [] },
                    { _id: 'sub_sci', name: 'Science (विज्ञान)', chapters: [], directTopics: [] },
                    { _id: 'sub_soc', name: 'Social Science (सामाजिक विज्ञान)', chapters: [], directTopics: [] },
                    { _id: 'sub_hin', name: 'Hindi (हिंदी)', chapters: [], directTopics: [] },
                    { _id: 'sub_eng', name: 'English (अंग्रेजी)', chapters: [], directTopics: [] },
                    { _id: 'sub_san', name: 'Sanskrit (संस्कृत)', chapters: [], directTopics: [] }
                  ]
                : [])));

  const subjectNames = activeSubjects.map((s: any) => s.name);

  const handleStart15Mocks = () => {
    triggerHaptic('heavy');
    requireAuth(() => {
      navigate(`/user/tests?exam=${exam._id || exam.id}`);
    });
  };

  const handleDownloadSyllabusPDF = () => {
    triggerHaptic('medium');
    const chaptersData = subjectNames.map((sName: string) => {
      const sKey = sName.toLowerCase();
      const bank = SUBJECT_CHAPTER_BANK[sKey];
      return {
        subjectName: sName,
        topics: bank?.chapters || [
          { name: `${sName} Core Curriculum`, weightage: 'Comprehensive', description: 'Official subject syllabus topics' }
        ]
      };
    });

    downloadSyllabusPDF({
      examName: exam.name || exam.title,
      conductingBody: exam.conductingBody || 'Official Board',
      durationMinutes: exam.duration || 60,
      totalMarks: exam.totalMarks || 200,
      positiveMarks: exam.positiveMarks || 2,
      negativeMarks: exam.negativeMarks || 0.50,
      sections: (exam.sections && exam.sections.length > 0) ? exam.sections.map((s: any) => ({
        name: s.name,
        questionsCount: s.questionsCount || 25,
        marks: s.marks || 50
      })) : (exam.subjectIds && exam.subjectIds.length > 0) ? exam.subjectIds.map((s: any) => ({
        name: typeof s === 'object' && s?.name ? s.name : String(s),
        questionsCount: Math.round((exam.totalMarks || 100) / (exam.subjectIds.length || 1)),
        marks: Math.round((exam.totalMarks || 100) / (exam.subjectIds.length || 1))
      })) : [],
      chapters: chaptersData
    });
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 sm:space-y-8 animate-fade-in pb-20">
      <SeoHead
        title={`${exam.name || exam.title} Syllabus, Exam Pattern & Weightage (2026–27) | Examlyn`}
        description={`Official-standard chapter-wise syllabus, topic weightage, and marking scheme for ${exam.name || exam.title} in Hindi and English. Download syllabus PDF on Examlyn.`}
        keywords={`${exam.name || exam.title} syllabus 2027, ${exam.name || exam.title} exam pattern, chapter weightage, Examlyn`}
        canonicalUrl={id ? `https://www.examlyn.in/user/exams/${id}/syllabus` : 'https://www.examlyn.in/user/syllabus'}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Exams & Boards', url: '/user/exams' },
          { name: `${exam.name || exam.title} Syllabus`, url: id ? `/user/exams/${id}/syllabus` : '/user/syllabus' }
        ]}
      />
      
      {/* ── BREADCRUMB & TOP HEADER ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/user/exams')}
          className="touch-target h-10 w-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              {exam.conductingBody || 'Official Board'}
            </span>
            <span className="text-xs text-slate-400 font-bold">• Official Notification Pattern</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            {exam.name || exam.title} Syllabus & Blueprint
          </h1>
        </div>
      </div>

      {/* ── EXAM SELECTOR CAROUSEL ── */}
      {allExams.length > 0 && (
        <div className="space-y-2 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1.5 text-slate-900 dark:text-white">
              <Target className="h-3.5 w-3.5 text-brand-500" />
              Switch Target Examination:
            </span>
            <span className="text-[10px] text-slate-400 font-normal">Click any exam to view its official syllabus blueprint</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {allExams.map((e: any) => {
              const isSelected = String(e._id) === String(exam._id) || e.slug === exam.slug;
              return (
                <button
                  key={e._id || e.slug}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCustomExamId(e._id);
                    navigate(`/user/syllabus/${e._id}`);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border ${
                    isSelected
                      ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand-500/50'
                  }`}
                >
                  {e.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── EXAM HERO BLUEPRINT CARD ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-950 to-slate-950 text-white p-6 sm:p-8 shadow-lg border border-brand-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-200 border border-white/15 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              100% Latest CBT Examination Pattern
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {exam.name || exam.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {exam.description || 'Access complete subject-wise syllabus, chapter weightage, high-yield topics, and full-length CBT mock tests.'}
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2.5">
            <Button
              variant="primary"
              size="lg"
              onClick={handleStart15Mocks}
              className="bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs sm:text-sm py-3 px-5 shadow-xl shadow-brand-500/30 justify-center"
              leftIcon={<Play className="h-4 w-4 fill-current" />}
            >
              Start Test Series
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={handleDownloadSyllabusPDF}
              className="border-white/30 text-white hover:bg-white/15 text-xs font-bold justify-center bg-white/10 shadow-sm"
              leftIcon={<Download className="h-4 w-4" />}
            >
              Download Syllabus PDF
            </Button>
          </div>
        </div>

        {/* Specs Pill Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/10 font-mono">
          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Total Duration</span>
            <span className="text-xl sm:text-2xl font-bold text-white mt-1 block">{exam.duration || 60} Mins</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Total Marks</span>
            <span className="text-xl sm:text-2xl font-bold text-white mt-1 block">{exam.totalMarks || 200} Marks</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Marking Scheme</span>
            <span className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1 block">+{exam.positiveMarks || 2} / -{exam.negativeMarks || 0.50}</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Full Mocks Available</span>
            <span className="text-xl sm:text-2xl font-bold text-amber-400 mt-1 block">{exam.mocksCount || 0} Papers</span>
          </div>
        </div>
      </div>

      {/* ── OFFICIAL NOTIFICATION SYLLABUS DOCUMENT (If published from Admin) ── */}
      {exam.syllabus && (
        <Card className="p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 pb-2 border-b border-slate-100 dark:border-slate-800">
            <FileText className="h-4 w-4" />
            Official Notification & Curriculum Details
          </div>
          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans">
            {exam.syllabus}
          </div>
        </Card>
      )}

      {/* ── SUBJECT BLUEPRINT SECTION ── */}
      {subjectNames.length === 0 ? (
        <Card className="p-10 sm:p-14 text-center space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-sm">
          <div className="h-16 w-16 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center mx-auto shadow-inner">
            <BookOpen className="h-8 w-8" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Official Syllabus Under Board Notification
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Subject curriculum and chapter weightage blueprints for <span className="font-bold text-slate-700 dark:text-slate-300">{exam.name || exam.title}</span> are dynamically synchronized with official exam conducting bodies. Mapped subjects will appear here automatically once released.
            </p>
          </div>
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/user/exams')}
              className="text-xs font-bold"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Browse All Examinations
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* ── SUBJECT SELECTOR TABS ── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-brand-600" />
                Subject-Wise Official Syllabus & Chapter Breakdown
              </h3>
              <Badge variant="brand">{subjectNames.length} Sections</Badge>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setActiveSubjectTab('all');
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-bold shrink-0 transition-all border ${
                  activeSubjectTab === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm border-transparent'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                All Sections Combined
              </button>

              {subjectNames.map((sName: string) => {
                const isSelected = activeSubjectTab.toLowerCase() === sName.toLowerCase();
                return (
                  <button
                    key={sName}
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveSubjectTab(sName.toLowerCase());
                    }}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold shrink-0 transition-all border ${
                      isSelected
                        ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-500/20 font-bold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {sName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── CHAPTER CARDS & HIGH YIELD TOPICS ── */}
          <div className="space-y-6">
            {subjectNames.map((sName: string) => {
              const sKey = sName.toLowerCase();
              if (activeSubjectTab !== 'all' && activeSubjectTab !== sKey) return null;

              const matchingSub = activeSubjects.find((s: any) => s.name?.toLowerCase() === sKey);
              const dbChapters = matchingSub?.chapters || [];
              const dbDirectTopics = matchingSub?.directTopics || [];

              const bankKey = Object.keys(SUBJECT_CHAPTER_BANK).find(k => 
                sKey.includes(k) || 
                k.includes(sKey) || 
                (sKey.includes('गणित') && k === 'mathematics') || 
                (sKey.includes('विज्ञान') && k === 'science') || 
                (sKey.includes('हिंदी') && k === 'hindi') || 
                (sKey.includes('संस्कृत') && k === 'sanskrit') || 
                (sKey.includes('सामाजिक') && k === 'social science') ||
                (sKey.includes('अंग्रेजी') && k === 'english')
              ) || sKey;

              const fallbackData = SUBJECT_CHAPTER_BANK[bankKey] || {
                highYieldTopics: [`${sName} Core Concepts`, 'Board & CBT Patterns', 'Formulae & Applications'],
                chapters: [
                  { name: `${sName} Foundation & Theory`, weightage: 'Core Section', description: 'Fundamental definitions, rules, theorems, and syllabus structure.' },
                  { name: `${sName} Applied Exercises & Numericals`, weightage: 'High Weightage', description: 'Problem solving sets, situational questions, and pattern analysis.' },
                  { name: `${sName} PYQ Trends & Review`, weightage: 'Revision', description: 'Curated previous year examination question sets and high-yield problems.' }
                ]
              };

              const chaptersToDisplay = dbChapters.length > 0
                ? dbChapters.map((c: any) => ({
                    name: c.name,
                    weightage: `${(c.topics || []).length || 2} Topics`,
                    description: (c.topics || []).map((t: any) => t.name).join(', ') || c.description || 'Core examination concepts and chapter test questions.'
                  }))
                : dbDirectTopics.length > 0
                  ? [{
                      name: `${sName} High-Yield Units`,
                      weightage: `${dbDirectTopics.length} Topics`,
                      description: dbDirectTopics.map((t: any) => typeof t === 'string' ? t : t.name).join(', ')
                    }]
                  : fallbackData.chapters;

              const highYieldList = dbDirectTopics.length > 0
                ? dbDirectTopics.slice(0, 6).map((t: any) => typeof t === 'string' ? t : t.name)
                : (dbChapters.length > 0
                    ? dbChapters.slice(0, 4).map((c: any) => c.name)
                    : fallbackData.highYieldTopics);

              return (
                <Card key={sName} className="p-6 space-y-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                  
                  {/* Subject Title & High Yield Tag */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-brand-500/10 text-brand-600 font-bold flex items-center justify-center text-sm">
                        {sName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{sName}</h4>
                        <p className="text-xs text-slate-500 font-medium">
                          {chaptersToDisplay.length} Chapters • Standard Sectional Weightage
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        triggerHaptic('heavy');
                        requireAuth(() => {
                          const sId = matchingSub?._id || matchingSub?.id || sName;
                          navigate(`/user/tests?exam=${resolvedExamId}&subject=${sId}`);
                        });
                      }}
                      className="text-xs font-bold self-start sm:self-auto"
                      leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                    >
                      Practice Section
                    </Button>
                  </div>

                  {/* High Yield Topics Banner */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-brand-500/5 to-transparent border border-amber-500/20 space-y-2">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-xs font-bold">
                      <Flame className="h-4 w-4 fill-current text-amber-500" />
                      Most Repeated & High-Yield CBT Topics
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {highYieldList.map((topic: string, i: number) => (
                        <span key={i} className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-500/30 text-slate-800 dark:text-slate-200">
                          ★ {topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Chapters Grid */}
                  <div className="space-y-3">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">Detailed Chapter Blueprint</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {chaptersToDisplay.map((ch: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-850/80 border border-slate-200/60 dark:border-slate-800 space-y-1.5 hover:border-brand-500/40 transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white leading-snug">
                              {idx + 1}. {ch.name}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-bold font-mono shrink-0">
                              {ch.weightage}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            {ch.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* ── BOTTOM CTA BAR ── */}
      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-lg font-bold text-white">Ready to test your preparation against this syllabus?</h3>
          <p className="text-xs text-slate-400">Launch full-length 100/150 question CBT mocks according to exact negative marking.</p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={handleStart15Mocks}
          className="bg-brand-500 hover:bg-brand-400 text-white font-bold text-xs sm:text-sm py-3.5 px-6 shadow-lg shadow-brand-500/30 shrink-0 w-full sm:w-auto justify-center"
          leftIcon={<Play className="h-4 w-4 fill-current" />}
        >
          Start Test Series
        </Button>
      </div>

    </div>
  );
};
