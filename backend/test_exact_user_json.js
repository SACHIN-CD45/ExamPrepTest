import mongoose from 'mongoose';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import { User } from './models/User.js';

const userJson = {
  "test_id": "SBI_CLERK_PRE_MOCK_01",
  "test_title": "SBI Clerk (Junior Associates) Preliminary Examination - Full Mock 01",
  "exam": "SBI Clerk Prelims",
  "level": "Senior Paper Setter Exam-Standard",
  "total_questions": 100,
  "total_marks": 100,
  "total_time_minutes": 60,
  "marking_scheme": {
    "correct": 1.0,
    "incorrect": -0.25
  },
  "sections": [
    {
      "section_name": "English Language",
      "section_id": "ENG_01",
      "time_minutes": 20,
      "total_questions": 30,
      "question_range": "1-30",
      "questions": [
        {
          "question_number": 1,
          "type": "Reading Comprehension",
          "passage": "In recent years, the Indian financial landscape has undergone a monumental shift driven by digital integration...",
          "question": "What is the primary factor enabling small merchants in smaller regions to access formal credit?",
          "options": {
            "A": "Direct financial assistance from the central government",
            "B": "Accumulation of verifiable digital transaction histories",
            "C": "Complete eradication of rural private moneylenders",
            "D": "Massive reductions in commercial banking lending rates",
            "E": "Compulsory offline financial literacy camps"
          },
          "correct_option": "B",
          "explanation": "According to the first paragraph, small merchants who process micro-transactions digitally generate quantifiable transaction histories, which enables formal credit access."
        }
      ]
    }
  ]
};

async function testIngestion() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');

  const admin = await User.findOne({ role: { $in: ['SUPER_ADMIN', 'ADMIN'] } });
  if (!admin) {
    console.error('No admin found');
    process.exit(1);
  }

  const token = jwt.sign(
    { id: admin._id, email: admin.email, role: admin.role },
    process.env.JWT_SECRET || 'prepmaster_super_admin_jwt_secret_key_2026',
    { expiresIn: '1h' }
  );

  console.log(`Testing with admin: ${admin.email} (${admin.role})`);

  const res = await fetch('http://localhost:5001/api/staging/packages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      packages: [userJson]
    })
  });

  const body = await res.json();
  console.log('HTTP Status:', res.status);
  console.log('Response body:', JSON.stringify(body, null, 2));

  await mongoose.disconnect();
}

testIngestion().catch(console.error);
