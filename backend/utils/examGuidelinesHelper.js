/**
 * Official Examination Guidelines & Blueprint Generator
 * Dynamically constructs verified, syllabus-aligned test instructions
 * based on Exam Conduct Body, Syllabus, Type, Duration, Marks, and Penalty Rules.
 */
export function generateDefaultInstructions({
  examName = 'Official Competitive Examination',
  title = '',
  subjectName = '',
  topic = '',
  duration = 60,
  totalQuestions = 50,
  totalMarks = 50,
  positiveMarks = 1,
  negativeMarks = 0,
  type = 'full_mock',
  conductingBody = 'Official Board / Examination Council'
}) {
  const isZeroPenalty = Number(negativeMarks) === 0;
  const posVal = Number(positiveMarks) || 1;
  const negVal = isZeroPenalty ? 0 : Math.abs(Number(negativeMarks));

  const negText = isZeroPenalty
    ? '✅ कोई नकारात्मक अंकन नहीं (NO Negative Marking): गलत उत्तर देने पर कोई अंक नहीं काटे जाएंगे।'
    : `⚠️ नकारात्मक अंकन (Negative Marking): प्रत्येक गलत उत्तर के लिए -${negVal} अंक काटा जाएगा।`;

  const posText = `🎯 सही उत्तर (Correct Response): प्रत्येक सही उत्तर के लिए +${posVal} अंक निर्धारित हैं।`;

  const paperTypeLabel = 
    type === 'practice' || type === 'practice_test' ? 'अध्याय अभ्यास परीक्षण (Subject & Topic Practice Set)' :
    type === 'sectional' || type === 'subject_test' ? 'विषय अनुभागीय टेस्ट (Subject Sectional Mock)' :
    type === 'topic_wise' ? 'टॉपिक-वाइज टेस्ट (Targeted Topic Test)' :
    type === 'pyq' ? 'विगत वर्ष प्रश्न पत्र (Previous Year Solved Paper)' :
    type === 'live' || type === 'live_test' ? 'अखिल भारतीय लाइव अरीना (All-India Live Mega Mock)' :
    'सम्पूर्ण मॉक टेस्ट (Full-Length CBT Mock Examination)';

  return `आधिकारिक परीक्षा दिशानिर्देश एवं पैटर्न निर्देश (${examName}):
1. परीक्षा का प्रारूप: यह प्रश्न पत्र ${paperTypeLabel} के अंतर्गत नवीनतम परीक्षा पैटर्न एवं निर्धारित पाठ्यक्रम (Syllabus) के अनुरूप तैयार किया गया है।
2. प्रश्नों की संख्या एवं कुल अंक: इस प्रश्न पत्र में कुल ${totalQuestions} बहुविकल्पीय प्रश्न (MCQs) सम्मिलित हैं, जिनका कुल पूर्णांक ${totalMarks} अंक है।
3. समय सीमा: इस परीक्षा के लिए कुल समय अवधि ${duration} मिनट निर्धारित है। परीक्षा प्रारंभ होते ही स्क्रीन के शीर्ष पर उल्टी गिनती (Countdown Clock) शुरू हो जाएगी।
4. अंकन योजना (Marking Scheme):
   • ${posText}
   • ${negText}
5. प्रश्न नेविगेशन एवं पैलेट: परीक्षार्थी प्रश्न पैलेट के माध्यम से किसी भी प्रश्न पर सीधे पहुँच सकते हैं या 'Next / Previous' बटन का उपयोग कर सकते हैं।
6. समीक्षा हेतु अंकन (Mark for Review): किसी भी संदेहास्पद प्रश्न को समीक्षा के लिए चिह्नित किया जा सकता है, जिसे अंतिम जमा करने से पूर्व दोबारा देखा जा सकता है।
7. परीक्षा परिणाम एवं विश्लेषण: परीक्षा पूर्ण होने के तुरंत बाद परीक्षार्थी को ऑल-इंडिया रैंक, सटीकता प्रतिशत (Accuracy), परसेंटाइल स्कोर एवं सभी प्रश्नों का विस्तृत स्टेप-बाय-स्टेप हल प्रदर्शित होगा।
8. निष्पक्षता एवं आचार संहिता: परीक्षा के दौरान ब्राउज़र टैब बदलना या अनुचित साधनों का उपयोग वर्जित है।`;
}
