import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Blog from '../models/Blog.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

const SEO_ARTICLES = [
  {
    slug: 'railway-rrb-ntpc-shift-wise-question-trends-repeated-patterns',
    title: 'RRB NTPC Repeated Questions & High-Yield Topics (2026–27 Science & Static GK)',
    titleHi: 'रेलवे RRB NTPC बार-बार पूछे जाने वाले प्रश्न एवं महत्वपूर्ण टॉपिक (2026–27 विज्ञान व स्टेटिक GK)',
    category: 'Preparation Strategy',
    featuredImage: '/images/blog-railways-ssc.jpg',
    summary: 'Updated 2026–27 shift-wise analysis of RRB NTPC CBT-1 & CBT-2 repeated General Science, Static GK, Maths, and Reasoning concepts with a structured mock test revision checklist.',
    summaryHi: 'RRB NTPC CBT-1 और CBT-2 में बार-बार पूछे जाने वाले सामान्य विज्ञान, स्टेटिक GK, गणित और रीजनिंग टॉपिक का 2026–27 विश्लेषण।',
    relatedExamName: 'RRB NTPC',
    metaTitle: 'RRB NTPC Repeated Questions 2026–27: Most Asked Science & Static GK Topics',
    metaDescription: 'Master the most repeated questions in RRB NTPC CBT-1 & CBT-2 across General Science, Static GK, Maths, and Reasoning. Practice free bilingual RRB NTPC mock tests.',
    keywords: ['most repeated questions in rrb ntpc', 'RRB NTPC repeated questions 2027', 'RRB NTPC science important topics', 'RRB NTPC free mock test Hindi English', 'Railway NTPC static GK'],
    tags: ['RRB NTPC', 'Railway Exams', 'Repeated Questions', 'Science MCQs', 'Static GK'],
    author: { name: 'Examlyn Research Wing', role: 'Railway Exam Specialists', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 6,
    isFeatured: true,
    isPublished: true,
    content: `## RRB NTPC Repeated Questions & Shift-Wise Blueprint (2026–27)

Railway Recruitment Board (RRB) NTPC exams test speed, accuracy, and revision depth across General Awareness, Mathematics, and General Intelligence & Reasoning. Analyzing previous cycle shifts shows that core NCERT Science and Static GK concepts appear repeatedly across morning and evening shifts.

### 1. Most Repeated General Science Topics (10–14 Questions)
1. **Acids, Bases, Salts & Common Chemical Names:** Baking Soda (NaHCO₃), Washing Soda (Na₂CO₃·10H₂O), Bleaching Powder (CaOCl₂), Plaster of Paris (CaSO₄·½H₂O), and pH values of daily substances.
2. **Periodic Table Trends:** Atomic number, atomic radius, valency, electronegativity, noble gases, metalloids, and Mendeleev vs Modern Periodic Table rules.
3. **Human Physiology & Vitamins:** Deficiency diseases (Vitamin A, B1, B12, C, D, K), blood groups, hormones, kidney/nephron function, and bacterial vs viral diseases.
4. **Optics & Electricity:** Concave/convex mirror & lens formulas, power of lens (Diopter), Ohm's Law (V = IR), series/parallel resistance, and SI units (Pascal, Watt, Joule, Weber, Tesla).

### 2. Most Repeated Static GK & Polity Topics
- **Indian Constitution Articles:** Articles 14–32 (Fundamental Rights), 40, 44, 51A, 61, 72, 110, 123, 280, 324, and 352–360.
- **National Parks & Biosphere Reserves:** Kaziranga, Jim Corbett, Gir, Sundarbans, Keibul Lamjao, Silent Valley, and Ramsar wetland sites.
- **Classical Dances & Awards:** Bharatanatyam, Kathak, Kathakali, Kuchipudi, Odissi, Manipuri, Mohiniyattam, Sattriya, plus Bharat Ratna, Nobel Prize, and Padma awards.
- **UNESCO World Heritage Sites & Indian Space Missions:** ISRO Chandrayaan, Aditya-L1, Gaganyaan basics, and major Indian mountain passes and river tributaries.

### 3. Maths & Reasoning High-Scoring Chapters
| Subject | High-Weightage Chapters | Target Accuracy |
|---|---|---|
| **Mathematics** | Percentage, Profit & Loss, Ratio, SI/CI, Time & Work, Speed-Distance-Train, Trigonometry basics, Mensuration, Mean-Median-Mode | 85%+ |
| **Reasoning** | Coding-Decoding, Number Series, Syllogism, Blood Relations, Venn Diagrams, Analogy, Seating Arrangement | 90%+ |

### 4. Practical Free Revision Strategy
- Attempt one timed CBT mock test every 2–3 days and spend 45 minutes reviewing every wrong or skipped question.
- Use bilingual Hindi-English switching during practice if your official exam medium is Hindi.
- Revise chemical formulas, SI units, and Constitution Articles weekly using short notes and flashcards.`,
    contentHi: `## रेलवे RRB NTPC बार-बार पूछे जाने वाले प्रश्न (2026–27 ब्लूप्रिंट)

RRB NTPC CBT-1 और CBT-2 परीक्षाओं में पिछले वर्षों के प्रश्नपत्रों के विश्लेषण से स्पष्ट होता है कि सामान्य विज्ञान (NCERT कक्षा 9–10) और स्टेटिक GK के मुख्य अध्याय हर शिफ्ट में दोहराए जाते हैं।

### 1. सामान्य विज्ञान के सबसे महत्वपूर्ण टॉपिक
- **अम्ल, क्षार, लवण व रासायनिक नाम:** बेकिंग सोडा (NaHCO₃), धावन सोडा (Na₂CO₃·10H₂O), विरंजक चूर्ण (CaOCl₂), प्लास्टर ऑफ पेरिस (CaSO₄·½H₂O) और pH मान।
- **आवर्त सारणी:** परमाणु क्रमांक, संयोजकता, अक्रिय गैसें, उपधातु और आधुनिक आवर्त नियम।
- **मानव शरीर एवं विटामिन:** विटामिन A, B1, B12, C, D, K की कमी से रोग, जीवाणु बनाम विषाणु रोग और मानव रक्त समूह।
- **भौतिकी:** दर्पण एवं लेंस सूत्र, ओम का नियम (V = IR), SI मात्रक (पास्कल, वाट, जूल, वेबर, टेस्ला)।

### 2. स्टेटिक GK व भारतीय संविधान
- प्रमुख अनुच्छेद (14–32, 40, 44, 51A, 110, 280, 324, 352–360)।
- राष्ट्रीय उद्यान, रामसर स्थल, शास्त्रीय नृत्य, यूनेस्को विरासत स्थल एवं प्रमुख नदियाँ/दर्रे।`
  },
  {
    slug: 'up-police-constable-2026-expected-cut-off-analysis',
    title: 'UP Police Constable Cut-Off & Shift Normalization Safe Score Guide (2026–27)',
    titleHi: 'यूपी पुलिस कांस्टेबल संभावित कट-ऑफ एवं शिफ्ट नॉर्मलाइजेशन सेफ स्कोर गाइड (2026–27)',
    category: 'Cut-Off Analysis',
    featuredImage: '/images/blog-police-exams.jpg',
    summary: 'Complete UPPRPB UP Police Constable safe score benchmarks (UR, EWS, OBC, SC, ST), shift-wise normalization formula overview, negative marking math, and OMR practice plan.',
    summaryHi: 'यूपी पुलिस कांस्टेबल (UPPRPB) के लिए श्रेणी-वार सेफ स्कोर, शिफ्ट-वार नॉर्मलाइजेशन नियम, निगेटिव मार्किंग गणना और OMR अभ्यास रणनीति।',
    relatedExamName: 'UP Police Constable & SI (UPPRPB)',
    metaTitle: 'UP Police Constable Cut Off & Shift Normalization Safe Score 2026–27',
    metaDescription: 'Check UP Police Constable (UPPRPB) expected safe score for UR, OBC, EWS, SC & ST, shift-wise normalization tips, and free OMR/CBT practice guidance.',
    keywords: ['UP Police cut off 2026 2027', 'upp normalisation marks shift wise 2026', 'UP Police safe score UR OBC SC ST', 'UPPRPB Constable mock test', 'UP Police free test series'],
    tags: ['UP Police', 'UPPRPB', 'Cut Off', 'Safe Score', 'Normalization'],
    author: { name: 'Dr. Vivek Verma', role: 'Chief Exam Analyst', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## UP Police Constable (UPPRPB): Cut-Off & Shift Normalization Guide (2026–27)

The Uttar Pradesh Police Recruitment and Promotion Board (UPPRPB) conducts the Constable written exam for 150 multiple-choice questions carrying 2 marks each (300 total marks) with negative marking (-0.50 per wrong answer).

### 1. Indicative Safe Score Benchmarks (Out of 300 Marks)
*Note: Actual official cut-offs depend on vacancy count, total candidates, shift difficulty, and UPPRPB normalization.*

| Category | Indicative Safe Score (Male) | Indicative Safe Score (Female) |
|---|---|---|
| **Unreserved (UR / General)** | **215 – 225 Marks** | **200 – 210 Marks** |
| **OBC** | **208 – 218 Marks** | **195 – 205 Marks** |
| **EWS** | **205 – 215 Marks** | **190 – 200 Marks** |
| **SC** | **180 – 190 Marks** | **170 – 180 Marks** |
| **ST** | **155 – 165 Marks** | **145 – 155 Marks** |

### 2. How Shift-Wise Normalization Works
When a recruitment exam is held in multiple shifts, harder shifts receive an upward adjustment relative to easier shifts using statistical equalization. Blind guessing hurts heavily because each incorrect response costs 0.50 marks plus lowers your raw accuracy during normalization review.

### 3. Subject-Wise Score Targets
- **General Hindi (37 Qs):** Target 30–33 correct (grammar, samas, sandhi, muhavare, tadbhav-tatsam, literature authors).
- **Reasoning / Mental Ability (56+ Qs including Numerical Mental Ability):** Highest weightage — practice timed sets daily.
- **General Knowledge (38 Qs):** Focus on UP Special GK, Constitution, Modern History, Current Affairs, and Science.
- **Numerical Ability (19–20 Qs):** Arithmetic accuracy without wasting time on lengthy calculations.

### 4. OMR Sheet & Physical Preparation
Because UP Police written tests use OMR sheets, print A4 bubble sheets and practice filling 150 bubbles cleanly within the final 15 minutes of a 120-minute mock test.`,
    contentHi: `## यूपी पुलिस कांस्टेबल (UPPRPB) कट-ऑफ व नॉर्मलाइजेशन गाइड (2026–27)

उत्तर प्रदेश पुलिस भर्ती एवं प्रोन्नति बोर्ड (UPPRPB) की कांस्टेबल लिखित परीक्षा में 150 बहुविकल्पीय प्रश्न (300 अंक) होते हैं और प्रत्येक गलत उत्तर पर 0.50 अंक कटते हैं।

### 1. संभावित सेफ स्कोर (300 अंकों में से)
- **सामान्य (UR):** पुरुष 215–225 | महिला 200–210
- **OBC:** पुरुष 208–218 | महिला 195–205
- **EWS:** पुरुष 205–215 | महिला 190–200
- **SC:** पुरुष 180–190 | महिला 170–180
- **ST:** पुरुष 155–165 | महिला 145–155

*नोट: अंतिम कट-ऑफ रिक्तियों की संख्या, पेपर कठिनाई स्तर और आधिकारिक नॉर्मलाइजेशन के अनुसार बदलती है।*`
  },
  {
    slug: 'ssc-cgl-2026-tier-1-complete-syllabus-study-plan',
    title: 'SSC CGL Tier-1 Complete Syllabus, Chapter Weightage & 60-Day Study Plan (2026–27)',
    titleHi: 'SSC CGL टियर-1 संपूर्ण पाठ्यक्रम, चैप्टर वेटेज व 60-दिन की तैयारी रणनीति (2026–27)',
    category: 'Syllabus & Pattern',
    featuredImage: '/images/blog-railways-ssc.jpg',
    summary: 'Complete SSC CGL Tier-1 section-wise syllabus, high-weightage Maths/Reasoning/English/GK topics, time allocation strategy, and realistic 60-day mock test plan.',
    summaryHi: 'SSC CGL टियर-1 के सभी 4 विषयों का पाठ्यक्रम, महत्वपूर्ण टॉपिक वेटेज, समय प्रबंधन और 60 दिनों का मॉक टेस्ट प्लान।',
    relatedExamName: 'SSC CGL Tier-1',
    metaTitle: 'SSC CGL Tier-1 Syllabus, Weightage & 60-Day Study Plan (2026–27)',
    metaDescription: 'Follow the complete SSC CGL Tier-1 syllabus breakdown, Maths/English/Reasoning/GK chapter weightage, and 60-day free mock test schedule on Examlyn.',
    keywords: ['SSC CGL syllabus 2026 2027', 'SSC CGL free mock test', 'SSC CGL 60 day study plan', 'SSC CGL topic wise weightage', 'SSC CGL test series'],
    tags: ['SSC CGL', 'Syllabus', 'Study Plan', 'Mock Tests'],
    author: { name: 'Pooja Kashyap', role: 'Senior SSC Faculty', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 6,
    isFeatured: false,
    isPublished: true,
    content: `## SSC CGL Tier-1 Syllabus & 60-Day Strategy (2026–27)

SSC CGL Tier-1 contains 100 objective questions (200 marks) to be solved in 60 minutes with -0.50 negative marking per wrong answer.

### 1. Section-Wise Marks & Ideal Time Split
| Section | Questions | Marks | Ideal Time |
|---|---|---|---|
| **General Intelligence & Reasoning** | 25 | 50 | 14–15 min |
| **General Awareness** | 25 | 50 | 6–7 min |
| **Quantitative Aptitude** | 25 | 50 | 22–24 min |
| **English Comprehension** | 25 | 50 | 12–13 min |

### 2. High-Yield Topics Across Sections
- **Quantitative Aptitude:** Percentage, Ratio, Profit & Loss, Time & Work, SI/CI, Geometry (circles/triangles), Trigonometry identities, Algebra formulas, DI tables.
- **Reasoning:** Analogy, Series, Syllogism, Coding-Decoding, Mirror/Paper Folding, Blood Relations, Missing Numbers.
- **English:** Vocabulary (Synonyms/Antonyms/One-word/Idioms), Error Spotting, Active-Passive, Direct-Indirect, Cloze Test, Reading Comprehension.
- **General Awareness:** Polity Articles, Modern History, Geography rivers/parks, NCERT Science, Static GK, and last 8–10 months Current Affairs.

### 3. 60-Day Execution Plan
- **Days 1–20:** Finish core formulas, grammar rules, and topic-wise sectional quizzes.
- **Days 21–40:** Attempt 3 full-length bilingual CBT mocks per week and maintain a Mistake Notebook.
- **Days 41–60:** Shift to daily full mock + revision of weak chapters and repeated previous year questions (PYQs).`
  },
  {
    slug: 'bihar-board-class-10-most-important-questions-2027',
    title: 'Bihar Board (BSEB) Class 10 Most Important Questions & Model Paper Guide 2027',
    titleHi: 'बिहार बोर्ड (BSEB) कक्षा 10वीं सबसे महत्वपूर्ण प्रश्न और मॉडल पेपर 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'Complete BSEB Matric Class 10 (2027) preparation guide covering Science, Mathematics, Social Science, Hindi, Sanskrit & English most important objective and subjective topics plus OMR tips.',
    summaryHi: 'बिहार बोर्ड मैट्रिक (BSEB कक्षा 10वीं) 2027 के लिए विज्ञान, गणित, सामाजिक विज्ञान, हिंदी, संस्कृत और अंग्रेजी के सबसे महत्वपूर्ण ऑब्जेक्टिव व सब्जेक्टिव प्रश्न और OMR टिप्स।',
    relatedExamName: 'BSEB 10th Matric',
    metaTitle: 'Bihar Board Class 10 Most Important Questions 2027 | BSEB Matric Model Paper',
    metaDescription: 'Prepare Bihar Board Class 10 (BSEB Matric) 2027 with chapter-wise most important objective & subjective questions, model papers, syllabus blueprint & free OMR practice.',
    keywords: ['most important questions 10th bihar board', 'Bihar Board Class 10 model paper 2027', 'BSEB Matric objective questions 2027', 'Bihar Board 10th Science Maths important questions', '10th board important questions 2027'],
    tags: ['Bihar Board', 'BSEB', 'Class 10', 'Matric 2027', 'Important Questions'],
    author: { name: 'Examlyn Board Faculty', role: 'BSEB & State Board Mentors', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 7,
    isFeatured: true,
    isPublished: true,
    content: `## Bihar Board (BSEB) Class 10th Most Important Questions & Blueprint (2027)

For Bihar School Examination Board (BSEB) Matric 2027, strong performance in objective MCQs on the OMR sheet alongside crisp, diagram-supported subjective answers is the fastest path to 400+ marks.

### 1. Science (विज्ञान) — High-Priority Chapters
- **Physics:** प्रकाश का परावर्तन तथा अपवर्तन (दर्पण/लेंस सूत्र व किरण आरेख), मानव नेत्र तथा दृष्टि दोष, विद्युत (ओम का नियम, श्रेणी/समांतर क्रम), विद्युत धारा का चुंबकीय प्रभाव (फ्लेमिंग नियम)।
- **Chemistry:** रासायनिक समीकरण संतुलन, अम्ल-क्षार-लवण (बेकिंग सोडा, धावन सोडा, विरंजक चूर्ण, POP), धातु-अधातु (सक्रियता श्रेणी व धातुकर्म), कार्बन एवं उसके यौगिक (IUPAC व समजातीय श्रेणी)।
- **Biology:** जैव प्रक्रम (मानव हृदय, पाचन तंत्र, नेफ्रॉन का नामांकित चित्र), नियंत्रण एवं समन्वय, जनन, आनुवंशिकता (मेंडल नियम), हमारा पर्यावरण।

### 2. Mathematics (गणित) — Guaranteed Scoring Units
- **Trigonometry (त्रिकोणमिति):** अनुपात मान, सर्वसमिकाएँ और ऊँचाई-दूरी के दीर्घ उत्तरीय प्रश्न।
- **Quadratic Equations & AP (द्विघात समीकरण व समांतर श्रेढ़ी):** विविक्तकर D = b² - 4ac, n-वाँ पद व योगफल सूत्र।
- **Triangles & Coordinate Geometry:** थेल्स प्रमेय (BPT), पाइथागोरस प्रमेय, दूरी सूत्र व विभाजन सूत्र।
- **Statistics & Probability (सांख्यिकी व प्रायिकता):** माध्य, माध्यक, बहुलक और सरल प्रायिकता प्रश्न।

### 3. Social Science, Hindi, Sanskrit & English
- **Social Science:** यूरोप व भारत में राष्ट्रवाद, संसाधन व कृषि, लोकतंत्र व सत्ता की साझेदारी, मुद्रा-साख, आपदा प्रबंधन।
- **Hindi (गोधूलि व वर्णिका):** संधि, समास, कारक, उपसर्ग-प्रत्यय, निबंध और औपचारिक पत्र लेखन।
- **Sanskrit (पीयूषम्):** कारक विभक्ति, लकार/धातु रूप, संधि और लघु अनुच्छेद।
- **English:** Unseen passages, active-passive, direct-indirect, formal letters, and textbook prose/poetry summaries.

### 4. Practical OMR & Model Paper Checklist
- Solve at least 5 full model papers per subject on printable A4 OMR sheets.
- Practice marking OMR bubbles carefully with black/blue ballpoint pen without double-bubbling.
- Use Examlyn's free CBT quizzes and Board Model Paper hub to drill repeated chapter-wise MCQs daily.`,
    contentHi: `## बिहार बोर्ड (BSEB) कक्षा 10वीं मैट्रिक महत्वपूर्ण प्रश्न 2027

बिहार बोर्ड मैट्रिक परीक्षा में 400+ अंक लाने के लिए OMR ऑब्जेक्टिव प्रश्नों में उच्च सटीकता और साफ-सुथरे चित्र-युक्त सब्जेक्टिव उत्तर लिखना सबसे जरूरी है।

- **विज्ञान:** प्रकाश परावर्तन-अपवर्तन, विद्युत (ओम का नियम), अम्ल-क्षार-लवण (POP, बेकिंग सोडा), कार्बन यौगिक, मानव हृदय/नेफ्रॉन का चित्र, मेंडल नियम।
- **गणित:** त्रिकोणमिति, द्विघात समीकरण, समांतर श्रेढ़ी (AP), थेल्स प्रमेय, निर्देशांक ज्यामिति, माध्य-माध्यक-बहुलक व प्रायिकता।
- **सामाजिक विज्ञान:** भारत/यूरोप में राष्ट्रवाद, कृषि व संसाधन, लोकतंत्र व संघवाद, मुद्रा एवं साख, आपदा प्रबंधन।
- **हिंदी व संस्कृत:** व्याकरण (संधि, समास, कारक), निबंध, पत्र लेखन, गोधूलि/वर्णिका और पीयूषम्।`
  },
  {
    slug: 'bihar-board-class-12-most-important-questions-2027',
    title: 'Bihar Board (BSEB) Class 12 Most Important Questions — Science, Arts & Commerce 2027',
    titleHi: 'बिहार बोर्ड (BSEB) कक्षा 12वीं महत्वपूर्ण प्रश्न — साइंस, आर्ट्स एवं कॉमर्स 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'Subject-wise BSEB Inter (Class 12th) 2027 important chapters, derivations, long-answer questions, and objective practice strategy for PCM, PCB, Arts & Commerce.',
    summaryHi: 'बिहार बोर्ड इंटर (कक्षा 12वीं) 2027 साइंस (PCM/PCB), आर्ट्स व कॉमर्स के सभी मुख्य विषयों के महत्वपूर्ण प्रश्न और मॉडल पेपर तैयारी गाइड।',
    relatedExamName: 'BSEB 12th',
    metaTitle: 'Bihar Board Class 12 Most Important Questions 2027 | BSEB Inter Model Paper',
    metaDescription: 'Check Bihar Board Class 12 (BSEB Inter) 2027 important questions for Physics, Chemistry, Maths, Biology, History, Geography, Economics & Accountancy with model paper tips.',
    keywords: ['most important questions 12th bihar board', 'BSEB Inter 12th model paper 2027', 'Bihar Board 12th Physics Chemistry Maths important questions', 'Bihar Board 12th Arts Commerce 2027'],
    tags: ['Bihar Board', 'BSEB', 'Class 12', 'Inter 2027', 'Important Questions'],
    author: { name: 'Examlyn Board Faculty', role: 'Senior Secondary Specialists', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 6,
    isFeatured: false,
    isPublished: true,
    content: `## Bihar Board (BSEB) Class 12th (Inter) Important Questions Guide (2027)

Inter Class 12 exams reward structured formula sheets, clean derivations, labelled diagrams, and accurate OMR objective solving.

### 1. Science Stream (PCM & PCB)
- **Physics:** Gauss Law, Electric Dipole, Kirchhoff's Laws, Biot-Savart Law, Faraday's Electromagnetic Induction, Lens Maker's Formula, Photoelectric Effect, Logic Gates & Semiconductors.
- **Chemistry:** Solid State/Solutions (Raoult's Law, Molarity/Molality), Electrochemistry (Nernst equation), Chemical Kinetics, d & f Block, Coordination Compounds, Named Organic Reactions (Aldol, Cannizzaro, Kolbe, Reimer-Tiemann, Sandmeyer).
- **Mathematics:** Matrices & Determinants, Inverse Trigonometry, Continuity & Differentiability, Integration & Definite Integrals, Differential Equations, Vectors, 3D Geometry, Linear Programming & Probability.
- **Biology:** Reproduction in flowering plants & humans, Mendel & Molecular Basis of Inheritance (DNA replication/transcription), Biotechnology (PCR, Gel Electrophoresis), Ecology & Biodiversity.

### 2. Arts & Commerce High-Weightage Areas
- **History / Political Science / Geography:** Harappan civilization, Revolt of 1857, Indian National Movement, Constitution features, Globalization, Population & Human Development.
- **Accountancy / Business Studies / Economics:** Partnership admission/retirement, Company Share Capital, Cash Flow Statement, Management principles, Demand-Supply & National Income.

### 3. Revision Routine for 2027 Inter Exams
- Maintain one formula & named-reaction sheet per subject.
- Solve chapter-wise MCQs daily and attempt full timed model papers every weekend.`
  },
  {
    slug: 'cbse-class-10-12-important-questions-sample-papers-2027',
    title: 'CBSE Class 10 & 12 Sample Papers, Competency Questions & Important Chapters 2027',
    titleHi: 'CBSE कक्षा 10वीं व 12वीं सैंपल पेपर, कॉम्पिटेंसी प्रश्न व महत्वपूर्ण अध्याय 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'Complete guide to CBSE Class 10 & 12 (2026–27) competency-based MCQs, case-study questions, marking scheme strategy, and chapter weightage across NCERT subjects.',
    summaryHi: 'CBSE कक्षा 10वीं और 12वीं 2026–27 बोर्ड परीक्षा के लिए कॉम्पिटेंसी आधारित प्रश्न, केस-स्टडी प्रश्न, मार्किंग स्कीम और NCERT अध्याय वेटेज।',
    relatedExamName: 'CBSE Class 10 & 12',
    metaTitle: 'CBSE Class 10 & 12 Important Questions & Sample Papers 2027 (Marking Scheme)',
    metaDescription: 'Master CBSE Class 10 & 12 board exams 2027 with chapter-wise important questions, competency-based case studies, NCERT weightage & free online practice tests.',
    keywords: ['CBSE Class 10 sample paper 2027', 'CBSE Class 12 important questions 2027', 'CBSE competency based questions 2027', '10th board most important questions CBSE', '12th board important questions CBSE'],
    tags: ['CBSE', 'Class 10', 'Class 12', 'Sample Papers 2027'],
    author: { name: 'Examlyn Board Faculty', role: 'NCERT & CBSE Mentors', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## CBSE Class 10 & 12 Board Exam Guide (2027)

CBSE papers emphasize **conceptual clarity, assertion-reasoning, and real-life case-study questions** directly anchored to NCERT textbooks and Exemplar problems.

### 1. Class 10 High-Impact Focus Areas
- **Maths (Standard & Basic):** Real Numbers proofs, Quadratic Equations, Triangles (BPT), Trigonometry & Heights/Distances, Surface Areas & Volumes, Statistics & Probability.
- **Science:** Chemical Reactions, Acids-Bases-Salts, Carbon Compounds, Life Processes, Heredity, Light (ray diagrams), Electricity & Magnetism.
- **Social Science:** Nationalism in India & Europe, Resources/Agriculture, Federalism & Power Sharing, Money & Credit, Map Work (History + Geography).

### 2. Class 12 Core Scoring Strategy
- Write step-wise derivations with SI units to claim partial step-marking even on tough numericals.
- Practice 100% of NCERT in-text examples, back exercises, and assertion-reason MCQs.
- Attempt timed 3-hour sample papers in a quiet exam-like environment to build writing speed and time buffers for 15-minute final review.`
  },
  {
    slug: 'up-board-class-10-12-most-important-questions-model-paper-2027',
    title: 'UP Board (UPMSP) Class 10 & 12 Model Paper & Most Important Questions 2027',
    titleHi: 'यूपी बोर्ड (UPMSP) कक्षा 10वीं व 12वीं मॉडल पेपर और सबसे महत्वपूर्ण प्रश्न 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'UPMSP High School (Class 10) & Intermediate (Class 12) 2027 exam preparation guide covering Hindi, Maths, Science, Physics, Chemistry, English & OMR objective section.',
    summaryHi: 'यूपी बोर्ड (UPMSP) हाईस्कूल और इंटरमीडिएट 2027 के लिए हिंदी, गणित, विज्ञान, भौतिकी, रसायन और अंग्रेजी के महत्वपूर्ण प्रश्न व मॉडल पेपर रणनीति।',
    relatedExamName: 'UP Board (UPMSP)',
    metaTitle: 'UP Board Class 10 & 12 Model Paper & Important Questions 2027 (UPMSP)',
    metaDescription: 'Prepare UP Board (UPMSP) Class 10 & 12 exams 2027 with subject-wise most important questions, OMR objective tips, model papers, and free bilingual mock tests.',
    keywords: ['UP Board Class 10 model paper 2027', 'UP Board Class 12 important questions 2027', 'UPMSP model paper 2027', '10th UP board important questions', '12th UP board important questions'],
    tags: ['UP Board', 'UPMSP', 'Class 10', 'Class 12', 'Model Paper 2027'],
    author: { name: 'Examlyn Board Faculty', role: 'UPMSP Subject Specialists', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## UP Board (UPMSP) Class 10 & 12 Most Important Questions Guide (2027)

UPMSP High School (Class 10) features 20 OMR-based objective questions alongside descriptive long/short answer questions, making accuracy in both formats crucial.

### 1. Class 10 High School Key Chapters
- **Hindi:** हिंदी गद्य/पद्य साहित्य का विकास, रस, छंद, अलंकार, जीवन परिचय (जयशंकर प्रसाद, रामचंद्र शुक्ल, सूरदास, तुलसीदास), संस्कृत अनुवाद।
- **Mathematics:** वास्तविक संख्याएँ, दो चर वाले रैखिक समीकरण, द्विघात समीकरण, त्रिभुज, निर्देशांक ज्यामिति, त्रिकोणमिति, सांख्यिकी।
- **Science:** रासायनिक अभिक्रियाएँ, अम्ल-क्षार-लवण, धातु-अधातु, कार्बन यौगिक, जैव प्रक्रम, प्रकाश, विद्युत।

### 2. Class 12 Intermediate Focus Areas
- **Physics:** वैद्युत आवेश व क्षेत्र, धारा विद्युत, चुंबकीय प्रभाव, प्रकाशिकी, परमाणु/नाभिक, अर्धचालक इलेक्ट्रॉनिकी।
- **Chemistry:** विलयन, वैद्युत रसायन, रासायनिक बलगतिकी, उपसहसंयोजन यौगिक, एल्डिहाइड-कीटोन व ऐमीन।
- **English:** Reading passage, Letter to Editor, Article writing, Grammar transformations, Flamingo/Vistas short answers.

### 3. Smart UPMSP Preparation Routine
- Practice daily objective quizzes for the 20-mark OMR section.
- Solve previous 5 years' UPMSP question papers with neat headings and underlined key terms.`
  },
  {
    slug: 'mp-board-class-10-12-important-questions-blueprint-2027',
    title: 'MP Board (MPBSE) Class 10 & 12 Important Questions, Blueprint & Model Paper 2027',
    titleHi: 'एमपी बोर्ड (MPBSE) कक्षा 10वीं व 12वीं महत्वपूर्ण प्रश्न, ब्लूप्रिंट व मॉडल पेपर 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'Subject-wise MPBSE Class 10 & 12 (2027) exam blueprint, objective questions (Fill in blanks, True/False, Match, MCQ), and high-weightage revision chapters.',
    summaryHi: 'एमपी बोर्ड (MPBSE) कक्षा 10वीं व 12वीं 2027 के लिए ब्लूप्रिंट, ऑब्जेक्टिव प्रश्न बैंक और मॉडल पेपर अभ्यास रणनीति।',
    relatedExamName: 'MP Board (MPBSE)',
    metaTitle: 'MP Board Class 10 & 12 Important Questions & Model Paper 2027 (MPBSE)',
    metaDescription: 'Check MP Board (MPBSE) Class 10 & 12 important questions 2027, chapter blueprint, objective question practice & free downloadable study notes.',
    keywords: ['MP Board Class 10 model paper 2027', 'MPBSE Class 12 important questions 2027', 'MP Board blueprint 2027', 'MP Board question bank 2027'],
    tags: ['MP Board', 'MPBSE', 'Class 10', 'Class 12', 'Blueprint 2027'],
    author: { name: 'Examlyn Board Faculty', role: 'State Board Analysts', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## MP Board (MPBSE) Class 10 & 12 Preparation Guide (2027)

MPBSE exams allocate substantial marks to objective formats — MCQs, fill-in-the-blanks, true/false, matching pairs, and one-sentence answers — alongside structured 2-, 3-, and 4-mark descriptive questions.

### 1. High-Yield NCERT-Aligned Units
- **Class 10:** Polynomials, Quadratic Equations, Trigonometry, Statistics, Light, Electricity, Acids-Bases-Salts, Life Processes, Indian Economy & Nationalism.
- **Class 12:** Electrostatics, Current Electricity, Optics, Solutions, Electrochemistry, Named Organic Reactions, Matrices/Calculus, Business Management & Indian Economic Development.

### 2. Scoring Tips for MPBSE
- Revise objective questions strictly from NCERT key definitions, units, formulas, and dates.
- Practice writing 2-mark answers in crisp 2–3 lines and include labelled diagrams in Science/Biology.`
  },
  {
    slug: 'rajasthan-board-rbse-class-10-12-model-paper-important-questions-2027',
    title: 'Rajasthan Board (RBSE) Class 10 & 12 Model Papers & Important Questions 2027',
    titleHi: 'राजस्थान बोर्ड (RBSE) कक्षा 10वीं व 12वीं मॉडल पेपर और महत्वपूर्ण प्रश्न 2027',
    category: 'Board Exams',
    featuredImage: '/images/blog-boards-2027.jpg',
    summary: 'Complete RBSE Ajmer Class 10 & 12 (2027) model paper guide with NCERT chapter priorities, diagram practice, and free revision test strategy.',
    summaryHi: 'राजस्थान बोर्ड (RBSE अजमेर) कक्षा 10वीं और 12वीं 2027 के लिए मॉडल पेपर, महत्वपूर्ण प्रश्न और NCERT रिवीजन रणनीति।',
    relatedExamName: 'Rajasthan Board (RBSE)',
    metaTitle: 'RBSE Rajasthan Board Class 10 & 12 Model Paper & Important Questions 2027',
    metaDescription: 'Prepare RBSE Class 10 & 12 exams 2027 with Rajasthan Board model papers, chapter-wise important questions, Hindi-English study notes & timed practice tests.',
    keywords: ['RBSE Class 10 model paper 2027', 'Rajasthan Board Class 12 important questions 2027', 'RBSE blueprint 2027', 'RBSE board exam preparation 2027'],
    tags: ['Rajasthan Board', 'RBSE', 'Class 10', 'Class 12', 'Model Paper 2027'],
    author: { name: 'Examlyn Board Faculty', role: 'State Board Analysts', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## Rajasthan Board (RBSE) Class 10 & 12 Revision Guide (2027)

RBSE follows NCERT textbooks across Science, Maths, Social Science, and Senior Secondary streams. Combining model-paper solving with chapter-wise objective drills ensures high speed and clean presentation.

### 1. Core Priority Subjects
- **Class 10 Maths & Science:** Algebra, Geometry, Trigonometry, Statistics, Chemical Equations, Carbon Compounds, Life Processes, Electricity & Light.
- **Class 12 Science/Arts/Commerce:** NCERT derivations, numericals with correct units, map work (Geography/History), and Accountancy ledger/balance sheet formats.

### 2. Final 30-Day Strategy
- Solve 1 timed full model paper per subject every week.
- Review mistakes immediately using short revision capsules and Hindi-English flashcards.`
  },
  {
    slug: 'bihar-police-constable-free-mock-test-repeated-questions-2027',
    title: 'Bihar Police Constable (CSBC) Repeated GK, Science Questions & Mock Test Strategy 2027',
    titleHi: 'बिहार पुलिस कांस्टेबल (CSBC) महत्वपूर्ण GK व विज्ञान प्रश्न एवं फ्री मॉक टेस्ट रणनीति 2027',
    category: 'Preparation Strategy',
    featuredImage: '/images/blog-police-exams.jpg',
    summary: 'Complete CSBC Bihar Police Constable 2027 guide: 100-question OMR exam pattern, zero negative marking strategy, Bihar Special GK, Science & Hindi repeated topics.',
    summaryHi: 'बिहार पुलिस कांस्टेबल (CSBC) 2027 के लिए 100 प्रश्नों का OMR पैटर्न, नो निगेटिव मार्किंग रणनीति, बिहार स्पेशल GK और महत्वपूर्ण विज्ञान प्रश्न।',
    relatedExamName: 'Bihar Police Constable (CSBC)',
    metaTitle: 'Bihar Police Constable Repeated Questions & Free Mock Test Strategy 2027',
    metaDescription: 'Prepare CSBC Bihar Police Constable 2027 with repeated GK, Science & Hindi topics, zero negative marking tips, and free OMR/CBT mock tests on Examlyn.',
    keywords: ['Bihar Police Constable mock test free', 'Bihar Police repeated questions 2027', 'CSBC Bihar Police syllabus 2027', 'Bihar Police GK Science important questions'],
    tags: ['Bihar Police', 'CSBC', 'GK', 'Science', 'Free Mock Test'],
    author: { name: 'Examlyn Research Wing', role: 'State Police Exam Mentors', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 5,
    isFeatured: false,
    isPublished: true,
    content: `## Bihar Police Constable (CSBC) Preparation Blueprint (2027)

Central Selection Board of Constable (CSBC) Bihar Police exams follow a 10th-level syllabus covering Hindi, English, Maths, Social Science, General Science, General Knowledge, and Bihar Special Current Affairs (100 questions, 2 hours, no negative marking).

### 1. Most Repeated Subject Areas
- **General Science (25–30 Qs):** Motion & Force, Units, Electricity, Acids-Bases-Salts, Metals, Vitamins, Diseases, Cell & Genetics (NCERT Class 9–10).
- **Social Science & GK (35–40 Qs):** Modern History (1857–1947), Indian Constitution, Rivers & Agriculture, Five-Year Plans, and Bihar Special (Maurya/Gupta history, rivers, districts, census, state schemes).
- **Hindi, English & Maths (25–30 Qs):** Hindi grammar (sandhi, samas, vilom, paryayvachi), basic English grammar, Percentage, Profit/Loss, Time & Work, Average, SI/CI.

### 2. Zero Negative Marking Rule
Attempt all 100 questions! Eliminate 2 wrong options on uncertain questions first before making an educated choice, and reserve 15 minutes at the end to verify your OMR sheet bubbles.`
  },
  {
    slug: 'free-online-mock-test-series-video-classes-guide-2027',
    title: 'Free Online Mock Tests, Video Classes & Test Series — Complete Study Guide (2027)',
    titleHi: 'फ्री ऑनलाइन मॉक टेस्ट, वीडियो क्लास और टेस्ट सीरीज़ — संपूर्ण तैयारी गाइड (2027)',
    category: 'Exam Strategy',
    featuredImage: '/images/blog-railways-ssc.jpg',
    summary: 'How to use Examlyn free online CBT mock tests, free video batches, daily live test series, AI doubt solving, and printable A4 OMR kits for Boards, SSC, Railways & Police exams.',
    summaryHi: 'Examlyn पर फ्री ऑनलाइन CBT मॉक टेस्ट, फ्री वीडियो बैच, लाइव टेस्ट सीरीज़, AI डाउट सॉल्वर और प्रिंटेबल OMR शीट का सही उपयोग कैसे करें।',
    relatedExamName: 'All Govt & Board Exams',
    metaTitle: 'Free Online Mock Test, Free Video Class & Free Test Series Guide 2027 | Examlyn',
    metaDescription: 'Start free online mock tests, free video classes, daily live test series, and printable OMR practice in Hindi & English for Boards (10th–12th), SSC, RRB NTPC & Police.',
    keywords: ['free mock test', 'free video class', 'free test series', 'free online CBT mock test Hindi English', 'free board exam practice test 2027'],
    tags: ['Free Mock Test', 'Free Video Class', 'Free Test Series', 'Examlyn'],
    author: { name: 'Examlyn Editorial Board', role: 'Academic Mentors', avatar: '' },
    schemaType: 'Article',
    readTimeMinutes: 4,
    isFeatured: false,
    isPublished: true,
    content: `## How to Maximize Free Mock Tests, Video Classes & Test Series (2027)

Consistent practice beats passive reading. Here is a simple weekly system to use Examlyn's free learning tools effectively for Class 10th/11th/12th Boards, SSC, Railways, Banking, and Police exams.

### 1. Learn Concept First (Free Video Batches)
Open the **Video Batches** section to watch chapter-wise classes, download linked PDF notes, and solve topic quizzes right after each lecture.

### 2. Practice Under Real Timer (Free CBT Mock Tests)
Attempt full-length and sectional mocks in Hindi, English, or regional languages (Marathi, Gujarati, Telugu, Bengali). Always check your accuracy percentage, average time per question, and weak topics immediately after submitting.

### 3. Join Daily Live Test Series
Participate in scheduled live mocks to compare your score with All-India peers and build real exam-hall composure.

### 4. Clear Stuck Questions Instantly (AI Doubt Solver & OMR Kits)
Snap or type tricky Maths/Science questions into the AI Doubt Solver for step-by-step solutions. Teachers and self-study students can also download print-ready A4 question papers with barcoded OMR bubble sheets for offline classroom tests.`
  }
];

async function run() {
  if (!MONGO_URI) {
    console.error('MONGO_URI is missing.');
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI);
  let upserted = 0;
  let updated = 0;
  for (const art of SEO_ARTICLES) {
    const { slug, ...fields } = art;
    const res = await Blog.updateOne(
      { slug },
      {
        $set: { ...fields, slug },
        $setOnInsert: { viewsCount: 0, publishedAt: new Date() }
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0) upserted++;
    else if (res.modifiedCount > 0) updated++;
    console.log(`Synced blog: ${slug} (upserted=${res.upsertedCount}, modified=${res.modifiedCount})`);
  }
  const total = await Blog.countDocuments({ isPublished: true });
  console.log(`DONE! upserted=${upserted}, updated=${updated}, totalPublishedBlogs=${total}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed SEO blogs failed:', err);
  process.exit(1);
});
