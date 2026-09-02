import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';

export async function seedCollegeCategories() {
  try {
    // 1. Check or create Root Category: "College & University Degrees"
    let collegeRoot = await Category.findOne({ slug: 'college-degrees' });
    if (!collegeRoot) {
      collegeRoot = await Category.create({
        name: 'College & University Degrees',
        slug: 'college-degrees',
        parentId: null,
        type: 'college',
        level: 0,
        sortOrder: 2,
        icon: 'GraduationCap',
        description: 'B.Tech, BCA, B.Sc, B.Com, BA, Polytechnic, B.Ed, MBA, MCA, MBBS & Law Degree Programs',
        isActive: true
      });
      console.log('✅ Created root category: College & University Degrees');
    }

    const collegePrograms = [
      {
        name: 'B.Tech / B.E. Engineering',
        slug: 'btech-engineering',
        stream: 'Engineering & Technology',
        icon: 'GraduationCap',
        description: 'Computer Science, AI & ML, Mechanical, Civil, Electrical & Electronics Semester Practice & Core Concepts',
        sortOrder: 1,
        examName: 'B.Tech Engineering Semester & Core Technical Practice',
        examDesc: 'Engineering Mathematics, Data Structures, OOPs, Circuit Theory & Operating Systems 15-Mock Series'
      },
      {
        name: 'BCA & MCA (Computer Applications)',
        slug: 'bca-mca-it',
        stream: 'Computer Science & IT',
        icon: 'GraduationCap',
        description: 'Data Structures, Algorithms, DBMS, Web Development, Java, Python & Operating Systems',
        sortOrder: 2,
        examName: 'BCA & MCA IT Technical Foundation Series',
        examDesc: 'DBMS, Algorithms, Web Technologies, Computer Networks & Software Engineering Mock Papers'
      },
      {
        name: 'B.Sc & M.Sc (Pure Sciences)',
        slug: 'bsc-msc-sciences',
        stream: 'Science',
        icon: 'GraduationCap',
        description: 'Physics, Chemistry, Mathematics, Botany, Zoology & Biotechnology Semester Syllabus',
        sortOrder: 3,
        examName: 'B.Sc / M.Sc Pure Sciences Degree Series',
        examDesc: 'Physics, Organic & Inorganic Chemistry, Calculus, Differential Equations & Biology Practice Series'
      },
      {
        name: 'B.Com & M.Com (Commerce & Finance)',
        slug: 'bcom-mcom-commerce',
        stream: 'Commerce & Accounting',
        icon: 'GraduationCap',
        description: 'Financial Accounting, Corporate Law, Cost Accounting, Taxation, GST & Business Economics',
        sortOrder: 4,
        examName: 'B.Com & M.Com Accounting & Finance Series',
        examDesc: 'Financial Accounting, Corporate Law, Direct & Indirect Taxes, Auditing & Cost Accounting Series'
      },
      {
        name: 'B.A. & M.A. (Humanities & Social Sciences)',
        slug: 'ba-ma-humanities',
        stream: 'Arts & Humanities',
        icon: 'GraduationCap',
        description: 'Political Science, History, Economics, Psychology, Sociology, Geography & English Literature',
        sortOrder: 5,
        examName: 'B.A. / M.A. Humanities & Social Sciences Series',
        examDesc: 'Indian Polity, World History, Macroeconomics, Sociology & English Literature Semester Tests'
      },
      {
        name: 'Polytechnic & Diploma in Engineering',
        slug: 'polytechnic-diploma',
        stream: 'Technical Education',
        icon: 'Building2',
        description: 'Mechanical, Civil, Electrical, Automobile & Computer Engineering Diploma Courses',
        sortOrder: 6,
        examName: 'Polytechnic & Engineering Diploma Master Series',
        examDesc: 'Applied Physics, Applied Mathematics, Workshop Technology & Technical Mechanics Mocks'
      },
      {
        name: 'B.Ed & D.El.Ed (Teacher Education)',
        slug: 'bed-deled-education',
        stream: 'Education & Pedagogy',
        icon: 'Award',
        description: 'Childhood & Growing Up, Learning & Teaching, Pedagogy of School Subjects, Inclusive Education',
        sortOrder: 7,
        examName: 'B.Ed & D.El.Ed Teacher Education Series',
        examDesc: 'Educational Psychology, Teaching Methodology, Curriculum Development & Educational Tech Mocks'
      },
      {
        name: 'MBA & PGDM (Business Administration)',
        slug: 'mba-management',
        stream: 'Management',
        icon: 'Landmark',
        description: 'Marketing, Human Resources, Finance, Operations Management, Business Analytics & Strategic Management',
        sortOrder: 8,
        examName: 'MBA & PGDM Management Case Study Series',
        examDesc: 'Marketing Management, Financial Management, Organizational Behavior & Strategic Analysis Tests'
      },
      {
        name: 'MBBS, BDS & Pharmacy (Medical Sciences)',
        slug: 'medical-pharmacy',
        stream: 'Medical & Healthcare',
        icon: 'ShieldCheck',
        description: 'Anatomy, Physiology, Biochemistry, Pharmacology, Pathology, Microbiology, B.Pharm & D.Pharm',
        sortOrder: 9,
        examName: 'Medical Sciences & Pharmacy Foundation Series',
        examDesc: 'Human Anatomy, Pharmacology, Medicinal Chemistry, Pathology & Physiology Diagnostic Tests'
      },
      {
        name: 'LL.B & Judiciary (Law & Legal Studies)',
        slug: 'llb-law-judiciary',
        stream: 'Law & Justice',
        icon: 'Folder',
        description: 'Constitutional Law, IPC, CrPC, Contract Law, Jurisprudence, Family Law & Judiciary Foundation',
        sortOrder: 10,
        examName: 'LL.B & Judicial Services Foundation Series',
        examDesc: 'Constitutional Law of India, Indian Penal Code, Law of Torts, Civil Procedure Code Mocks'
      }
    ];

    // Fetch question pool for linking
    const sampleQuestions = await Question.find({ status: { $ne: 'archived' } }).limit(50).select('_id').lean();
    const sampleQIds = sampleQuestions.map(q => q._id);

    for (const prog of collegePrograms) {
      let cat = await Category.findOne({ slug: prog.slug });
      if (!cat) {
        cat = await Category.create({
          name: prog.name,
          slug: prog.slug,
          parentId: collegeRoot._id,
          type: 'college',
          level: 1,
          sortOrder: prog.sortOrder,
          icon: prog.icon,
          description: prog.description,
          stream: prog.stream,
          isActive: true
        });
      }

      // Provision Exam linked directly to this College Category
      const examSlug = `${prog.slug}-exam-series`;
      let exam = await Exam.findOne({ slug: examSlug });
      if (!exam) {
        exam = await Exam.create({
          name: prog.examName,
          slug: examSlug,
          description: prog.examDesc,
          conductingBody: 'University Academic Curriculum & Technical Board',
          categoryIds: [cat._id, collegeRoot._id],
          duration: 90,
          totalMarks: 100,
          positiveMarks: 1,
          negativeMarks: 0.25,
          status: 'published',
          totalTests: 15
        });
      }

      // Provision 5 full mock test papers for this exam
      const existingTestCount = await Test.countDocuments({ examId: exam._id });
      if (existingTestCount === 0) {
        const testsToCreate = [
          {
            title: `${prog.name} - Full Length Diagnostic Mock #01`,
            description: `Official comprehensive semester blueprint with detailed solutions & All-India percentile benchmark for ${prog.name}.`,
            examId: exam._id,
            categoryIds: [cat._id, collegeRoot._id],
            type: 'full_mock',
            duration: 90,
            totalMarks: 100,
            positiveMarks: 1,
            negativeMarks: 0.25,
            isFree: true,
            status: 'published',
            questionIds: sampleQIds.slice(0, 25),
            totalQuestions: 100
          },
          {
            title: `${prog.name} - Core Concept Practice Paper #02`,
            description: `Subject-focused rigorous practice test covering foundational principles and practical problem solving.`,
            examId: exam._id,
            categoryIds: [cat._id, collegeRoot._id],
            type: 'full_mock',
            duration: 90,
            totalMarks: 100,
            positiveMarks: 1,
            negativeMarks: 0.25,
            isFree: false,
            status: 'published',
            questionIds: sampleQIds.slice(10, 35),
            totalQuestions: 100
          },
          {
            title: `${prog.name} - Speed & Accuracy Booster #03`,
            description: `Timed mock test calibrated for semester scoring and national competitive advantage.`,
            examId: exam._id,
            categoryIds: [cat._id, collegeRoot._id],
            type: 'full_mock',
            duration: 60,
            totalMarks: 100,
            positiveMarks: 1,
            negativeMarks: 0.25,
            isFree: false,
            status: 'published',
            questionIds: sampleQIds.slice(5, 30),
            totalQuestions: 80
          },
          {
            title: `${prog.name} - Previous Year Question (PYQ) Mock #04`,
            description: `Authentic pattern past-year questions curated with step-by-step explanatory notes.`,
            examId: exam._id,
            categoryIds: [cat._id, collegeRoot._id],
            type: 'full_mock',
            duration: 90,
            totalMarks: 100,
            positiveMarks: 1,
            negativeMarks: 0.25,
            isFree: false,
            status: 'published',
            questionIds: sampleQIds.slice(15, 40),
            totalQuestions: 100
          },
          {
            title: `${prog.name} - All India Grand Mega Mock #05`,
            description: `National level full simulation test with live rank podium and AI weakness diagnostic report.`,
            examId: exam._id,
            categoryIds: [cat._id, collegeRoot._id],
            type: 'full_mock',
            duration: 90,
            totalMarks: 100,
            positiveMarks: 1,
            negativeMarks: 0.25,
            isFree: true,
            status: 'published',
            questionIds: sampleQIds.slice(0, 30),
            totalQuestions: 100
          }
        ];

        await Test.insertMany(testsToCreate);
      }
    }

    console.log('🎉 Seeded 10 College & University Degree streams + Official Exams + Mock Papers in MongoDB!');
  } catch (err) {
    console.error('Error seeding college categories:', err.message);
  }
}
