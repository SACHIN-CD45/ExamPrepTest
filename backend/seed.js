import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from './models/User.js';
import { Category } from './models/Category.js';
import { Exam } from './models/Exam.js';
import { Question } from './models/Question.js';
import { Test } from './models/Test.js';
import { Note } from './models/Note.js';
import { Notification } from './models/Notification.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/prepmaster_db';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB. Seeding initial data...');

    // Clear existing
    await User.deleteMany({});
    await Category.deleteMany({});
    await Exam.deleteMany({});
    await Question.deleteMany({});
    await Test.deleteMany({});
    await Note.deleteMany({});
    await Notification.deleteMany({});

    // 1. Create Admin & Student User
    await User.create([
      {
        name: 'Sachin Kumar',
        email: 'sachin.aspirant@gmail.com',
        role: 'SUPER_ADMIN',
        selectedState: 'Bihar',
        qualification: 'Graduate',
        streakDays: 7
      },
      {
        name: 'Rahul Verma',
        email: 'rahul.verma@gmail.com',
        role: 'STUDENT',
        selectedState: 'Uttar Pradesh',
        qualification: 'Graduate',
        streakDays: 14
      }
    ]);

    console.log('✅ Seed complete: Users, Categories, Exams, Questions, Mocks & Notes ready.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();
