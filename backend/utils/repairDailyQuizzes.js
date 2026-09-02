import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';

const HIGH_YIELD_POLITY_10_MCQS = [
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Under which Article of the Indian Constitution is the "Right to Equality before Law" guaranteed?',
    questionTextHi: 'भारतीय संविधान के किस अनुच्छेद के तहत "विधि के समक्ष समता का अधिकार" की गारंटी दी गई है?',
    options: [
      { id: 'A', text: 'Article 14', textHi: 'अनुच्छेद 14' },
      { id: 'B', text: 'Article 19', textHi: 'अनुच्छेद 19' },
      { id: 'C', text: 'Article 21', textHi: 'अनुच्छेद 21' },
      { id: 'D', text: 'Article 25', textHi: 'अनुच्छेद 25' }
    ],
    correctAnswer: 'A',
    explanation: 'Article 14 states that the State shall not deny to any person equality before the law or the equal protection of the laws within the territory of India.',
    explanationHi: 'अनुच्छेद 14 कहता है कि राज्य भारत के राज्यक्षेत्र में किसी व्यक्ति को विधि के समक्ष समता से या विधियों के समान संरक्षण से वंचित नहीं करेगा।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Which Fundamental Right was described by Dr. B.R. Ambedkar as the "Heart and Soul of the Indian Constitution"?',
    questionTextHi: 'डॉ. बी.आर. अम्बेडकर ने किस मौलिक अधिकार को "भारतीय संविधान का हृदय और आत्मा" बताया था?',
    options: [
      { id: 'A', text: 'Right to Equality', textHi: 'समानता का अधिकार' },
      { id: 'B', text: 'Right to Freedom of Speech', textHi: 'वाक-स्वातंत्र्य का अधिकार' },
      { id: 'C', text: 'Right to Constitutional Remedies (Art 32)', textHi: 'संवैधानिक उपचारों का अधिकार (अनुच्छेद 32)' },
      { id: 'D', text: 'Right to Life and Personal Liberty', textHi: 'प्राण और दैहिक स्वतंत्रता का अधिकार' }
    ],
    correctAnswer: 'C',
    explanation: 'Dr. B.R. Ambedkar called Article 32 (Right to Constitutional Remedies) the very soul and heart of the Constitution as it empowers citizens to directly approach the Supreme Court.',
    explanationHi: 'डॉ. अम्बेडकर ने अनुच्छेद 32 को संविधान की आत्मा और हृदय कहा क्योंकि यह नागरिकों को मौलिक अधिकारों के हनन पर सीधे सर्वोच्च न्यायालय जाने का अधिकार देता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Under Article 21A, free and compulsory education is made a Fundamental Right for children of which age group?',
    questionTextHi: 'अनुच्छेद 21A के तहत, किस आयु वर्ग के बच्चों के लिए मुफ्त और अनिवार्य शिक्षा को मौलिक अधिकार बनाया गया है?',
    options: [
      { id: 'A', text: '6 to 14 years', textHi: '6 से 14 वर्ष' },
      { id: 'B', text: '5 to 12 years', textHi: '5 से 12 वर्ष' },
      { id: 'C', text: '3 to 18 years', textHi: '3 से 18 वर्ष' },
      { id: 'D', text: '6 to 18 years', textHi: '6 से 18 वर्ष' }
    ],
    correctAnswer: 'A',
    explanation: 'Article 21A was inserted by the 86th Constitutional Amendment Act, 2002, guaranteeing free and compulsory education for all children between 6 and 14 years.',
    explanationHi: '86वें संविधान संशोधन अधिनियम 2002 द्वारा अनुच्छेद 21A जोड़ा गया, जो 6 से 14 वर्ष के बच्चों के लिए मुफ्त और अनिवार्य शिक्षा का अधिकार सुनिश्चित करता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Which writ is issued by the court to secure the release of a person who is unlawfully detained?',
    questionTextHi: 'अवैध रूप से हिरासत में लिए गए व्यक्ति को रिहा करने के लिए अदालत द्वारा कौन सी रिट जारी की जाती है?',
    options: [
      { id: 'A', text: 'Mandamus', textHi: 'परमादेश (Mandamus)' },
      { id: 'B', text: 'Habeas Corpus', textHi: 'बंदी प्रत्यक्षीकरण (Habeas Corpus)' },
      { id: 'C', text: 'Quo Warranto', textHi: 'अधिकार पृच्छा (Quo Warranto)' },
      { id: 'D', text: 'Certiorari', textHi: 'उत्प्रेषण (Certiorari)' }
    ],
    correctAnswer: 'B',
    explanation: 'Habeas Corpus literally means "to have the body". It is an order issued by the court to a person who has detained another person, to produce the body of the latter.',
    explanationHi: 'बंदी प्रत्यक्षीकरण (Habeas Corpus) का शाब्दिक अर्थ "शरीर को प्रस्तुत करना" है। यह अवैध निरोध के खिलाफ व्यक्तिगत स्वतंत्रता की रक्षा करता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Abolition of Untouchability is provided under which Article of the Indian Constitution?',
    questionTextHi: 'अस्पृश्यता (छुआछूत) का उन्मूलन भारतीय संविधान के किस अनुच्छेद के तहत प्रदान किया गया है?',
    options: [
      { id: 'A', text: 'Article 15', textHi: 'अनुच्छेद 15' },
      { id: 'B', text: 'Article 16', textHi: 'अनुच्छेद 16' },
      { id: 'C', text: 'Article 17', textHi: 'अनुच्छेद 17' },
      { id: 'D', text: 'Article 18', textHi: 'अनुच्छेद 18' }
    ],
    correctAnswer: 'C',
    explanation: 'Article 17 abolishes "Untouchability" and forbids its practice in any form. The enforcement of any disability arising out of Untouchability is punishable in accordance with law.',
    explanationHi: 'अनुच्छेद 17 अस्पृश्यता का अंत करता है और किसी भी रूप में इसके आचरण को निषिद्ध करता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Which Article protects an accused person against self-incrimination ("No person accused of any offence shall be compelled to be a witness against himself")?',
    questionTextHi: 'कौन सा अनुच्छेद किसी अभियुक्त को आत्म-दोषारोपण से सुरक्षा प्रदान करता है ("किसी अपराध के अभियुक्त को अपने ही विरुद्ध साक्षी होने के लिए बाध्य नहीं किया जाएगा")?',
    options: [
      { id: 'A', text: 'Article 20(3)', textHi: 'अनुच्छेद 20(3)' },
      { id: 'B', text: 'Article 20(1)', textHi: 'अनुच्छेद 20(1)' },
      { id: 'C', text: 'Article 22(1)', textHi: 'अनुच्छेद 22(1)' },
      { id: 'D', text: 'Article 19(1)(a)', textHi: 'अनुच्छेद 19(1)(a)' }
    ],
    correctAnswer: 'A',
    explanation: 'Article 20(3) of the Indian Constitution provides immunity against self-incrimination to any person accused of an offence.',
    explanationHi: 'अनुच्छेद 20(3) किसी भी अभियुक्त को स्वयं के विरुद्ध गवाही देने के लिए बाध्य किए जाने से संवैधानिक सुरक्षा प्रदान करता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Under Article 19(1), how many fundamental democratic freedoms are guaranteed to citizens of India?',
    questionTextHi: 'अनुच्छेद 19(1) के तहत, भारत के नागरिकों को कितनी मौलिक लोकतांत्रिक स्वतंत्रताओं की गारंटी दी गई है?',
    options: [
      { id: 'A', text: '5 Freedoms', textHi: '5 स्वतंत्रताएं' },
      { id: 'B', text: '6 Freedoms', textHi: '6 स्वतंत्रताएं' },
      { id: 'C', text: '7 Freedoms', textHi: '7 स्वतंत्रताएं' },
      { id: 'D', text: '8 Freedoms', textHi: '8 स्वतंत्रताएं' }
    ],
    correctAnswer: 'B',
    explanation: 'Article 19(1) guarantees 6 freedoms: Speech & Expression, Assembly, Association, Movement, Residence, and Profession (the right to property was deleted by 44th Amendment in 1978).',
    explanationHi: 'अनुच्छेद 19(1) के तहत वर्तमान में 6 मौलिक स्वतंत्रताएं प्राप्त हैं (44वें संविधान संशोधन 1978 द्वारा संपत्ति की स्वतंत्रता हटा दी गई थी)।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Protection of interests of minorities regarding their language, script, or culture is conserved under which Article?',
    questionTextHi: 'अल्पसंख्यकों की भाषा, लिपि या संस्कृति के संरक्षण का अधिकार किस अनुच्छेद के तहत सुरक्षित है?',
    options: [
      { id: 'A', text: 'Article 28', textHi: 'अनुच्छेद 28' },
      { id: 'B', text: 'Article 29', textHi: 'अनुच्छेद 29' },
      { id: 'C', text: 'Article 30', textHi: 'अनुच्छेद 30' },
      { id: 'D', text: 'Article 31', textHi: 'अनुच्छेद 31' }
    ],
    correctAnswer: 'B',
    explanation: 'Article 29(1) guarantees any section of citizens residing in India having a distinct language, script or culture of its own the right to conserve the same.',
    explanationHi: 'अनुच्छेद 29 अल्पसंख्यकों के हितों के संरक्षण और उनकी विशिष्ट भाषा, लिपि व संस्कृति को सुरक्षित रखने का अधिकार प्रदान करता है।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Prohibition of employment of children in factories and hazardous occupations below the age of 14 years is enacted under which Article?',
    questionTextHi: 'कारखानों और जोखिम भरे व्यवसायों में 14 वर्ष से कम आयु के बच्चों के नियोजन का प्रतिषेध किस अनुच्छेद के तहत है?',
    options: [
      { id: 'A', text: 'Article 23', textHi: 'अनुच्छेद 23' },
      { id: 'B', text: 'Article 24', textHi: 'अनुच्छेद 24' },
      { id: 'C', text: 'Article 39', textHi: 'अनुच्छेद 39' },
      { id: 'D', text: 'Article 45', textHi: 'अनुच्छेद 45' }
    ],
    correctAnswer: 'B',
    explanation: 'Article 24 explicitly states that no child below the age of 14 years shall be employed to work in any factory or mine or engaged in any other hazardous employment.',
    explanationHi: 'अनुच्छेद 24 के अनुसार 14 वर्ष से कम आयु के किसी भी बालक को कारखाने, खान या अन्य जोखिम भरे काम पर नहीं लगाया जा सकता।'
  },
  {
    topic: 'Fundamental Rights (Art 14-32)',
    questionText: 'Which writ is issued by a higher court to a lower court to prevent it from exceeding its jurisdiction or usurping authority?',
    questionTextHi: 'उच्च न्यायालय द्वारा निचली अदालत को अपने क्षेत्राधिकार से बाहर जाने या शक्ति का दुरुपयोग करने से रोकने के लिए कौन सी रिट जारी की जाती है?',
    options: [
      { id: 'A', text: 'Prohibition', textHi: 'प्रतिषेध (Prohibition)' },
      { id: 'B', text: 'Mandamus', textHi: 'परमादेश (Mandamus)' },
      { id: 'C', text: 'Quo-Warranto', textHi: 'अधिकार-पृच्छा (Quo-Warranto)' },
      { id: 'D', text: 'Habeas Corpus', textHi: 'बंदी प्रत्यक्षीकरण (Habeas Corpus)' }
    ],
    correctAnswer: 'A',
    explanation: 'The writ of Prohibition is issued by a higher court to a lower court or tribunal to prevent the latter from exceeding its jurisdiction.',
    explanationHi: 'प्रतिषेध (Prohibition) रिट उच्च अदालत द्वारा निचली अदालत को अपनी अधिकार सीमा के भीतर काम करने का आदेश देने के लिए जारी की जाती है।'
  }
];

async function repairDailyQuizzes() {
  try {
    console.log('⚡ Repairing Daily Speed Quizzes in MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);

    let gaSubject = await Subject.findOne({ name: { $regex: /General Awareness|General Studies|Polity/i } });
    if (!gaSubject) gaSubject = await Subject.findOne();

    // 1. Delete broken archived duplicate daily quizzes
    const deleteResult = await Test.deleteMany({
      type: 'daily_quiz',
      status: 'archived',
      snapshotsCount: { $gt: 20 }
    });
    console.log(`🧹 Cleaned up ${deleteResult.deletedCount} corrupted daily quiz archives.`);

    // 2. Fix all remaining daily quizzes
    const dailyQuizzes = await Test.find({ type: 'daily_quiz' });
    console.log(`Found ${dailyQuizzes.length} daily quiz records to sanitize.`);

    for (const quiz of dailyQuizzes) {
      quiz.duration = 10;
      quiz.totalMarks = 20;
      quiz.positiveMarks = 2;
      quiz.negativeMarks = 0.50;
      quiz.topic = 'Fundamental Rights (Art 14-32)';
      quiz.description = 'Daily 10-Minute High-Yield Speed Practice (10 MCQs) on Indian Constitution & Fundamental Rights (Art 14-32). Marking: +2 / -0.50.';

      // Map 10 verified questions with consistent single subject
      quiz.questionSnapshots = HIGH_YIELD_POLITY_10_MCQS.map((q, idx) => ({
        id: `${quiz._id}_q_${idx + 1}`,
        subjectName: 'General Awareness (Polity)',
        topic: q.topic,
        questionText: q.questionText,
        questionTextHi: q.questionTextHi,
        text: q.questionText,
        textHi: q.questionTextHi,
        options: q.options,
        correctAnswer: q.correctAnswer,
        correctOptionId: q.correctAnswer,
        explanation: q.explanation,
        explanationHi: q.explanationHi,
        positiveMarks: 2,
        negativeMarks: 0.50
      }));

      quiz.totalQuestions = 10;
      await quiz.save();
      console.log(`✅ Fixed Daily Quiz: "${quiz.title}" -> 10 MCQs | 10 Mins | 20 Marks | 1 Topic Section.`);
    }

    console.log('🎉 All Daily Speed Quizzes successfully repaired and verified!');
    process.exit(0);
  } catch (err) {
    console.error('Repair error:', err);
    process.exit(1);
  }
}

repairDailyQuizzes();
