import mongoose from 'mongoose';
import { MistakeVault } from '../models/MistakeVault.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

const sampleMistakes = [
  {
    userId: 'guest_student',
    userName: 'Candidate Aspirant',
    questionId: 'q-percentage-01',
    testTitle: 'SSC CGL Tier-1 Full Mock #01',
    subjectName: 'Quantitative Aptitude',
    topic: 'Percentage & Profit Loss',
    questionText: 'If the price of petrol increases by 25%, by what percentage must a car owner reduce consumption so that his expenditure remains unchanged?',
    questionTextHi: 'यदि पेट्रोल की कीमत में 25% की वृद्धि होती है, तो एक कार मालिक को अपनी खपत में कितने प्रतिशत की कमी करनी चाहिए ताकि उसका खर्च अपरिवर्तित रहे?',
    options: [
      { id: 'A', text: '25%', textHi: '25%' },
      { id: 'B', text: '20%', textHi: '20%' },
      { id: 'C', text: '16.66%', textHi: '16.66%' },
      { id: 'D', text: '30%', textHi: '30%' }
    ],
    correctAnswer: 'B',
    userSelectedAnswer: 'A',
    explanation: 'Formula for expenditure constant: Reduction % = [R / (100 + R)] * 100\n= [25 / (100 + 25)] * 100 = (25 / 125) * 100 = 20%.',
    explanationHi: 'खर्च स्थिर रहने का सूत्र: कमी % = [R / (100 + R)] * 100\n= [25 / (100 + 25)] * 100 = (25 / 125) * 100 = 20%.',
    difficulty: 'medium',
    isMastered: false,
    reviewCount: 2,
    lastAttemptedAt: new Date()
  },
  {
    userId: 'guest_student',
    userName: 'Candidate Aspirant',
    questionId: 'q-syllogism-01',
    testTitle: 'Reasoning Ability Sectional Drill #01',
    subjectName: 'Reasoning Ability',
    topic: 'Syllogism',
    questionText: 'Statements: Some kings are queens. All queens are beautiful.\nConclusions:\nI. All kings are beautiful.\nII. Some kings are beautiful.',
    questionTextHi: 'कथन: कुछ राजा रानियाँ हैं। सभी रानियाँ सुंदर हैं।\nनिष्कर्ष:\nI. सभी राजा सुंदर हैं।\nII. कुछ राजा सुंदर हैं।',
    options: [
      { id: 'A', text: 'Only conclusion I follows', textHi: 'केवल निष्कर्ष I निकलता है' },
      { id: 'B', text: 'Only conclusion II follows', textHi: 'केवल निष्कर्ष II निकलता है' },
      { id: 'C', text: 'Both I and II follow', textHi: 'I और II दोनों निकलते हैं' },
      { id: 'D', text: 'Neither I nor II follows', textHi: 'न तो I और न ही II निकलता है' }
    ],
    correctAnswer: 'B',
    userSelectedAnswer: 'C',
    explanation: 'From Statements: (Some Kings are Queens) + (All Queens are Beautiful) => (Some Kings are Beautiful). Conclusion I (All kings are beautiful) cannot be definitely inferred.',
    explanationHi: 'कथनों से: (कुछ राजा रानियाँ हैं) + (सभी रानियाँ सुंदर हैं) => (कुछ राजा सुंदर हैं)। अतः केवल निष्कर्ष II निकलता है।',
    difficulty: 'easy',
    isMastered: false,
    reviewCount: 1,
    lastAttemptedAt: new Date()
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const m of sampleMistakes) {
      await MistakeVault.findOneAndUpdate(
        { userId: m.userId, questionId: m.questionId },
        m,
        { upsert: true, new: true }
      );
    }

    console.log('✅ Mistake Vault seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

seed();
