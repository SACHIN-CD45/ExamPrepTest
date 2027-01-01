import express from 'express';
import mongoose from 'mongoose';
import { TestAttempt } from '../models/TestAttempt.js';
import { Test } from '../models/Test.js';
import { User } from '../models/User.js';
import { Note } from '../models/Note.js';
import { MistakeVault } from '../models/MistakeVault.js';
import { cacheEngine } from '../utils/cache.js';
import { optionalAuth, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { sendTestResultEmail } from '../utils/emailService.js';

const router = express.Router();

const isAttemptOwnerOrAdmin = (attempt, user) => {
  if (!attempt?.userId) return true; // Guest/anonymous attempt without linked user
  if (!user) return false;
  if (ADMIN_ROLES.includes(user.role)) return true;
  return String(attempt.userId) === String(user._id);
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. REAL-TIME ANSWER AUTOSAVE (During Test Execution)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.post('/autosave', optionalAuth, async (req, res) => {
  try {
    const { attemptId, questionId, selectedOptionId, status, timeSpentSeconds } = req.body;

    if (!attemptId || !mongoose.Types.ObjectId.isValid(attemptId)) {
      return res.json({ success: true, message: 'Autosaved in local buffer' });
    }

    const existing = await TestAttempt.findById(attemptId).select('userId').lean();
    if (!existing || !isAttemptOwnerOrAdmin(existing, req.user)) {
      return res.status(403).json({ success: false, error: 'Unauthorized to modify this attempt.' });
    }

    const safeQId = String(questionId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeQId) {
      return res.status(400).json({ success: false, error: 'Valid questionId is required.' });
    }

    const updateField = {};
    if (selectedOptionId !== undefined) {
      updateField[`answers.${safeQId}.chosenOption`] = selectedOptionId;
      updateField[`answers.${safeQId}.status`] = status || 'answered';
      updateField[`answers.${safeQId}.timeSpent`] = Number(timeSpentSeconds) || 0;
    }

    await TestAttempt.findByIdAndUpdate(attemptId, {
      $set: updateField,
      $inc: { timeSpentSeconds: 1 }
    });

    res.json({ success: true, message: 'Answer synced to server' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 2. SERVER-AUTHORITATIVE TEST SUBMISSION & AUTOMATIC RESULT EVALUATION
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.post('/submit', optionalAuth, async (req, res) => {
  try {
    const {
      testId,
      userName = 'Aspirant',
      userAvatar,
      selectedState = 'All India',
      timeSpentSeconds = 0,
      answers = {},
      antiCheatEvents = []
    } = req.body;
    const userId = req.user?._id ? String(req.user._id) : undefined;

    if (!testId || !mongoose.Types.ObjectId.isValid(testId)) {
      return res.status(400).json({ success: false, error: 'Valid testId is required for submission.' });
    }

    const test = await Test.findById(testId).populate('questionIds');
    if (!test) {
      return res.status(404).json({ success: false, error: 'Examination test paper not found.' });
    }

    const testTitle = test.title || 'Competitive Mock Test';
    const examName = test.examId?.name || test.title || 'Government Competitive Examination';
    const testPositiveMarks = test.positiveMarks !== undefined ? Number(test.positiveMarks) : 2;
    const testNegativeMarks = test.negativeMarks !== undefined ? Number(test.negativeMarks) : 0;

    const maxAllowedTime = ((test.duration || 60) * 60) + 300; // test duration + 5 min grace
    const sanitizedTimeSpent = Math.min(Math.max(1, Number(timeSpentSeconds) || 1), maxAllowedTime);

    const questions = (test?.questionSnapshots && test.questionSnapshots.length > 0)
      ? test.questionSnapshots
      : (test?.questionIds || []);

    let score = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const evaluatedAnswers = {};

    const sectionStats = {};
    if (test?.sections && test.sections.length > 0) {
      test.sections.forEach(s => {
        sectionStats[s.id || s.name] = {
          sectionId: s.id || s.name,
          sectionName: s.name,
          score: 0,
          maxScore: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
          positiveMarks: s.positiveMarks !== undefined ? Number(s.positiveMarks) : testPositiveMarks,
          negativeMarks: s.negativeMarks !== undefined ? Number(s.negativeMarks) : testNegativeMarks
        };
      });
    } else {
      sectionStats['default'] = {
        sectionId: 'default',
        sectionName: 'General Section',
        score: 0,
        maxScore: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        positiveMarks: testPositiveMarks,
        negativeMarks: testNegativeMarks
      };
    }

    // Question-by-question scoring
    if (questions.length > 0) {
      questions.forEach((q, idx) => {
        // Robust multi-key lookup for student's answer
        const possibleKeys = [
          q.id ? String(q.id) : null,
          `${testId}_q_${idx}`,
          q.questionId ? String(q.questionId) : null,
          q._id ? String(q._id) : null,
          `q_${idx}`,
          String(idx)
        ].filter(Boolean);

        let studentAns = {};
        for (const key of possibleKeys) {
          if (answers[key] !== undefined && answers[key] !== null) {
            studentAns = answers[key];
            break;
          }
        }

        // Support both object { selectedOptionId: 'B' } and direct string 'B'
        let rawSelected = null;
        if (typeof studentAns === 'string') {
          rawSelected = studentAns;
        } else if (studentAns && typeof studentAns === 'object') {
          rawSelected = studentAns.selectedOptionId || studentAns.chosenOption || studentAns.selectedOption || null;
        }
        const chosenOption = rawSelected ? String(rawSelected).toUpperCase().trim() : null;

        const qId = String(q.id || q.questionId || q._id || `${testId}_q_${idx}`);

        // CRITICAL: Validate and normalize correctAnswer resilience (supports A-F, 1-4, Hindi, option text)
        const rawCorrect = q.correctAnswer || q.correct_option || q.correctOption;
        let normalizedCorrect = rawCorrect ? String(rawCorrect).replace(/^[\s(\[{<"']+|[\s)\]}>"':.]+$/g, '').toUpperCase().trim() : null;

        if (normalizedCorrect) {
          if (/^[1-6]$/.test(normalizedCorrect)) {
            normalizedCorrect = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(normalizedCorrect, 10) - 1];
          } else if (['क', 'ख', 'ग', 'घ', 'ङ'].includes(normalizedCorrect)) {
            const hMap = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
            normalizedCorrect = hMap[normalizedCorrect];
          } else if (normalizedCorrect.startsWith('OPTION')) {
            const num = normalizedCorrect.replace('OPTION', '').trim();
            if (/^[1-6]$/.test(num)) {
              normalizedCorrect = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(num, 10) - 1];
            } else if (['A', 'B', 'C', 'D', 'E', 'F'].includes(num)) {
              normalizedCorrect = num;
            }
          } else if (Array.isArray(q.options) && q.options.length > 0 && !['A', 'B', 'C', 'D', 'E', 'F'].includes(normalizedCorrect)) {
            // Check if rawCorrect matches an option's text
            const matchOpt = q.options.find(o => String(o.text || '').trim().toLowerCase() === String(rawCorrect).trim().toLowerCase());
            if (matchOpt && matchOpt.id) {
              normalizedCorrect = String(matchOpt.id).toUpperCase().trim();
            }
          }
        }

        const qType = q.questionType || (q.numericalRange || (!q.options || q.options.length === 0) ? 'numerical' : 'single_choice');
        
        // Handle Subjective / Descriptive Board Questions (Self-Evaluation / Step-by-Step Marking Scheme)
        if (qType === 'subjective' || qType === 'descriptive') {
          const userSubmitted = chosenOption !== undefined && chosenOption !== null && String(chosenOption).trim() !== '';
          if (!userSubmitted) {
            skippedCount++;
          }
          evaluatedAnswers[qId] = {
            questionId: qId,
            questionText: q.questionText || `Question ${idx + 1}`,
            questionTextHi: q.questionTextHi || '',
            questionType: qType,
            options: [],
            correctAnswer: rawCorrect || q.explanation || 'See Official Step-by-Step Marking Scheme',
            chosenOption: chosenOption || '',
            isCorrect: false,
            isSkipped: !userSubmitted,
            isSubjective: true,
            requiresSelfEvaluation: true,
            marksAwarded: 0,
            positiveMarks: q.positiveMarks || 5,
            explanation: q.explanation || q.solution || '',
            explanationHi: q.explanationHi || q.solutionHi || ''
          };
          return;
        }

        const isNonMcq = qType === 'numerical' || qType === 'fill_blank' || (!q.options || q.options.length === 0);

        const validAnswerLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
        const hasValidCorrectAnswer = isNonMcq 
          ? Boolean(rawCorrect || q.blankAnswer)
          : Boolean(normalizedCorrect && validAnswerLetters.includes(normalizedCorrect));

        if (!hasValidCorrectAnswer) {
          console.warn(`[SCORING] Question ${qId} (idx ${idx}) has invalid correctAnswer: "${rawCorrect}" — skipping scoring`);
          skippedCount++;
          evaluatedAnswers[qId] = {
            questionId: qId,
            questionText: q.questionText || `Question ${idx + 1}`,
            questionTextHi: q.questionTextHi || '',
            questionType: qType,
            options: q.options || [],
            correctAnswer: null,
            chosenOption,
            isCorrect: false,
            isSkipped: true,
            isUnevaluable: true,
            marksAwarded: 0,
            explanation: q.explanation || q.solution || '',
            explanationHi: q.explanationHi || q.solutionHi || '',
            reason: 'MISSING_OR_INVALID_CORRECT_ANSWER'
          };
          return; // Skip this question entirely
        }

        const correctKey = isNonMcq ? String(rawCorrect || q.blankAnswer || '').trim() : normalizedCorrect;
        const qPosMarks = q.positiveMarks !== undefined ? Number(q.positiveMarks) : testPositiveMarks;
        const qNegMarks = q.negativeMarks !== undefined ? Number(q.negativeMarks) : testNegativeMarks;

        let isCorrect = false;
        let isSkipped = true;
        let marksAwarded = 0;

        if (chosenOption !== undefined && chosenOption !== null && String(chosenOption).trim() !== '') {
          isSkipped = false;
          const cleanUserAns = String(chosenOption).trim();

          if (isNonMcq) {
            // Check numerical or fill in the blank
            const targetVal = String(rawCorrect || q.blankAnswer || '').trim();
            if (q.numericalRange && q.numericalRange.min !== undefined && q.numericalRange.max !== undefined) {
              const numVal = parseFloat(cleanUserAns);
              if (!isNaN(numVal) && numVal >= q.numericalRange.min && numVal <= q.numericalRange.max) {
                isCorrect = true;
              }
            } else if (!isNaN(parseFloat(cleanUserAns)) && !isNaN(parseFloat(targetVal))) {
              if (Math.abs(parseFloat(cleanUserAns) - parseFloat(targetVal)) < 0.001) {
                isCorrect = true;
              }
            } else if (cleanUserAns.toLowerCase() === targetVal.toLowerCase()) {
              isCorrect = true;
            }
          } else {
            // Standard MCQ
            if (cleanUserAns.toUpperCase() === normalizedCorrect) {
              isCorrect = true;
            }
          }

          if (isCorrect) {
            correctCount++;
            marksAwarded = qPosMarks;
            score += qPosMarks;
          } else {
            wrongCount++;
            marksAwarded = -qNegMarks;
            score -= qNegMarks;

            // Auto-save to Mistake Vault ONLY for authenticated candidates (never for guest)
            if (userId && String(userId) !== 'guest_student' && qId && q.questionText) {
              const studentIdentifier = String(userId);
              MistakeVault.findOneAndUpdate(
                { userId: studentIdentifier, questionId: q.questionId || q._id || qId },
                {
                  userId: studentIdentifier,
                  userName: userName || 'Candidate Aspirant',
                  questionId: q.questionId || q._id || qId,
                  testId: testId || test._id,
                  testTitle,
                  questionText: q.questionText,
                  questionTextHi: q.questionTextHi || '',
                  options: q.options || [],
                  correctAnswer: correctKey,
                  chosenOption,
                  explanation: q.explanation || q.solution || '',
                  subjectName: q.subjectName || 'General',
                  topic: q.topic || test.topic || '',
                  difficulty: q.difficulty || 'medium',
                  attemptedAt: new Date()
                },
                { upsert: true, new: true }
              ).catch(e => console.error('MistakeVault Save Error:', e.message));
            }
          }
        } else {
          skippedCount++;
        }

        evaluatedAnswers[qId] = {
          questionId: qId,
          questionText: q.questionText || `Question ${idx + 1}`,
          questionTextHi: q.questionTextHi || '',
          questionType: qType,
          image: q.image || q.imageUrl || q.diagramUrl || '',
          columnA: q.columnA || [],
          columnB: q.columnB || [],
          options: q.options || [],
          correctAnswer: correctKey,
          chosenOption,
          isCorrect,
          isSkipped,
          marksAwarded,
          explanation: q.explanation || q.solution || '',
          explanationHi: q.explanationHi || q.solutionHi || '',
          timeSpent: studentAns.timeSpent || studentAns.timeSpentSeconds || 0
        };

        const secKey = q.subjectName || (test?.sections?.[0]?.name) || 'General Section';
        const foundSec = Object.values(sectionStats).find(s => s.sectionName === secKey) || Object.values(sectionStats)[0];
        if (foundSec) {
          foundSec.maxScore += qPosMarks;
          foundSec.score += marksAwarded;
          if (isCorrect) foundSec.correct++;
          else if (!isSkipped) foundSec.wrong++;
          else foundSec.skipped++;
        }
      });
    } else {
      // CRITICAL FIX: When no questions are loaded, we CANNOT evaluate answers
      // as correct. Mark all as unevaluable instead of blindly awarding marks.
      console.warn(`[SCORING] Test ${testId} has 0 questions loaded — cannot evaluate. Marking all answers as unevaluable.`);
      Object.keys(answers).forEach((qKey) => {
        const ans = answers[qKey];
        const chosen = ans.selectedOptionId ? String(ans.selectedOptionId).toUpperCase() : null;
        if (chosen) {
          // Cannot determine correctness without question data
          skippedCount++;
          evaluatedAnswers[qKey] = {
            questionId: qKey,
            chosenOption: chosen,
            isCorrect: false,
            isSkipped: true,
            isUnevaluable: true,
            marksAwarded: 0,
            reason: 'NO_QUESTION_DATA_AVAILABLE'
          };
        } else {
          skippedCount++;
        }
      });
    }

    const totalQuestions = questions.length || Object.keys(answers).length || 100;
    const attemptedCount = correctCount + wrongCount;
    const accuracy = attemptedCount > 0 ? (correctCount / attemptedCount) * 100 : 0;
    const totalMarks = test?.totalMarks || (totalQuestions * testPositiveMarks);

    const sectionBreakdown = Object.values(sectionStats).map(s => ({
      sectionId: s.sectionId,
      sectionName: s.sectionName,
      score: Number(s.score.toFixed(2)),
      maxScore: s.maxScore || (totalMarks / Math.max(1, Object.keys(sectionStats).length)),
      correct: s.correct,
      wrong: s.wrong,
      skipped: s.skipped,
      accuracy: (s.correct + s.wrong) > 0 ? Number(((s.correct / (s.correct + s.wrong)) * 100).toFixed(1)) : 0
    }));

    // Real Percentile & Rank from MongoDB
    const filterId = test?._id || new mongoose.Types.ObjectId();
    const existingAttempts = await TestAttempt.countDocuments({ testId: filterId });
    const betterScoresCount = await TestAttempt.countDocuments({ testId: filterId, score: { $gt: score } });
    const allIndiaRank = betterScoresCount + 1;
    const totalParticipants = existingAttempts + 1;
    const percentile = Number((((totalParticipants - allIndiaRank + 1) / totalParticipants) * 100).toFixed(1));

    const stateBetterCount = await TestAttempt.countDocuments({
      testId: filterId,
      score: { $gt: score }
    });
    const stateRank = stateBetterCount + 1;

    const validUserId = userId && mongoose.Types.ObjectId.isValid(userId)
      ? userId
      : (await User.findOne({ role: 'STUDENT' }))?._id || new mongoose.Types.ObjectId();

    // Fetch user's social category (UR / OBC_NCL / EWS / SC / ST)
    let candidateCategory = req.body.socialCategory || req.body.userCategory || 'UR';
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      const userDoc = await User.findById(userId).select('socialCategory').lean();
      if (userDoc?.socialCategory) {
        candidateCategory = userDoc.socialCategory;
      }
    }

    const betterCategoryCount = await TestAttempt.countDocuments({
      testId: filterId,
      userCategory: candidateCategory,
      score: { $gt: score }
    });
    const existingCategoryCount = await TestAttempt.countDocuments({
      testId: filterId,
      userCategory: candidateCategory
    });
    const categoryRank = betterCategoryCount + 1;
    const totalCategoryParticipants = existingCategoryCount + 1;

    const attempt = await TestAttempt.create({
      testId: filterId,
      testTitle,
      examName,
      userId: validUserId,
      userName,
      userAvatar: userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      startTime: new Date(Date.now() - (sanitizedTimeSpent * 1000)),
      submitTime: new Date(),
      answers: evaluatedAnswers,
      score: Math.max(0, Math.min(totalMarks, Number(score.toFixed(2)))),
      totalMarks,
      correctCount,
      wrongCount,
      skippedCount,
      accuracy: Number(accuracy.toFixed(1)),
      percentile,
      allIndiaRank,
      totalParticipants,
      stateRank,
      userCategory: candidateCategory,
      categoryRank,
      totalCategoryParticipants,
      timeSpentSeconds: sanitizedTimeSpent,
      sectionBreakdown,
      securityEvents: Array.isArray(antiCheatEvents) ? antiCheatEvents : [],
      warningCount: antiCheatEvents.length
    });

    if (test?._id) {
      await Test.findByIdAndUpdate(test._id, { $inc: { attemptsCount: 1 } });
    }

    // Invalidate leaderboard cache for instant real-time ranking update
    cacheEngine.invalidateByTag('leaderboard');

    const now = new Date();
    const effectiveEnd = test?.liveEndDate || test?.endAt || null;
    const isLiveType = test?.type === 'live' || test?.status === 'live' || test?.isLive;
    const isLiveWindowStillActive = Boolean(isLiveType && effectiveEnd && now < new Date(effectiveEnd));

    if (isLiveWindowStillActive) {
      return res.status(201).json({
        success: true,
        isLiveWindowStillActive: true,
        isResultLocked: true,
        resultReleaseAt: effectiveEnd,
        message: 'Live Mock responses submitted and locked successfully. Official answer keys, solutions, and All India Rank will be published once the live test window closes.',
        attempt: {
          _id: attempt._id,
          id: String(attempt._id),
          testId: filterId,
          testTitle,
          examName,
          submitTime: attempt.submitTime,
          timeSpentSeconds: sanitizedTimeSpent,
          totalQuestions: Object.keys(evaluatedAnswers).length,
          totalAttempted: correctCount + wrongCount,
          isResultLocked: true,
          resultReleaseAt: effectiveEnd
        }
      });
    }

    // Fire-and-forget Test Report email (never delays CBT submit at 10k scale)
    if (req.user?.email) {
      sendTestResultEmail(req.user.email, req.user.name || userName, {
        attemptId: String(attempt._id),
        testTitle: attempt.testTitle,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        accuracy: attempt.accuracy,
        percentile: attempt.percentile,
        allIndiaRank: attempt.allIndiaRank,
        totalParticipants: attempt.totalParticipants,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        skippedCount: attempt.skippedCount,
        timeSpentSeconds: sanitizedTimeSpent,
        durationMinutes: test.duration || 60
      }).catch((mailErr) => console.warn('[EmailService] Test report email skipped:', mailErr?.message));
    }

    res.status(201).json({
      success: true,
      isResultLocked: false,
      message: 'Examination submitted and evaluated successfully',
      attempt: {
        ...attempt.toObject(),
        evaluatedAnswers,
        expectedCutoffs: test?.expectedCutoffs && test.expectedCutoffs.ur > 0 ? test.expectedCutoffs : {
          ur: Math.round(totalMarks * 0.70),
          obc: Math.round(totalMarks * 0.65),
          ews: Math.round(totalMarks * 0.62),
          sc: Math.round(totalMarks * 0.55),
          st: Math.round(totalMarks * 0.50)
        },
        topperAverageSpeedSeconds: test?.topperAverageSpeedSeconds || 28
      }
    });
  } catch (err) {
    console.error('Test Submission Evaluation Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 2B. CAMERA & OFFLINE OMR EVALUATION (The Teacher Loop & Student Scan)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.post('/evaluate-omr', optionalAuth, async (req, res) => {
  try {
    const {
      testId,
      bookletSet = 'A',
      answers = {},
      studentName = 'Aspirant',
      rollNumber = '1001',
      userId
    } = req.body;

    let test = null;
    if (testId && mongoose.Types.ObjectId.isValid(testId)) {
      test = await Test.findById(testId).populate('questionIds');
    }
    if (!test) {
      test = await Test.findOne({ status: { $ne: 'archived' } }).populate('questionIds');
    }

    if (!test) {
      return res.status(404).json({ success: false, error: 'Target test not found for OMR evaluation.' });
    }

    const testPositiveMarks = test.positiveMarks || 1;
    const testNegativeMarks = test.negativeMarks !== undefined ? test.negativeMarks : 0;
    const questions = (test?.questionSnapshots && test.questionSnapshots.length > 0)
      ? test.questionSnapshots
      : (test?.questionIds || []);

    const totalQuestions = questions.length || Object.keys(answers).length || 50;

    let correctCount = 0;
    let wrongCount = 0;
    let attempted = 0;
    const questionsResult = [];

    for (let i = 1; i <= totalQuestions; i++) {
      const q = questions[i - 1];
      const rawOfficial = q?.correctAnswer || q?.correct_option || q?.correctOption || q?.correctOptionId;
      let officialAns = rawOfficial ? String(rawOfficial).replace(/^[\s(\[{<"']+|[\s)\]}>"':.]+$/g, '').trim().toUpperCase() : null;
      
      const rawCandidateAns = answers[i] || answers[String(i)] || null;
      const candidateAns = rawCandidateAns ? String(rawCandidateAns).trim().toUpperCase() : null;

      // Normalize official answer (numeric 1-4, Hindi, Option prefixes)
      if (officialAns) {
        if (/^[1-6]$/.test(officialAns)) {
          officialAns = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(officialAns, 10) - 1];
        } else if (['क', 'ख', 'ग', 'घ', 'ङ'].includes(officialAns)) {
          const hMap = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
          officialAns = hMap[officialAns];
        } else if (officialAns.startsWith('OPTION')) {
          const num = officialAns.replace('OPTION', '').trim();
          if (/^[1-6]$/.test(num)) officialAns = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(num, 10) - 1];
          else if (['A', 'B', 'C', 'D', 'E', 'F'].includes(num)) officialAns = num;
        } else if (Array.isArray(q?.options) && q.options.length > 0 && !['A', 'B', 'C', 'D', 'E', 'F'].includes(officialAns)) {
          const matchOpt = q.options.find(o => String(o.text || '').trim().toLowerCase() === String(rawOfficial).trim().toLowerCase());
          if (matchOpt && matchOpt.id) officialAns = String(matchOpt.id).toUpperCase().trim();
        }
      }

      let status = 'unattempted';
      let isCorrect = false;

      if (candidateAns && ['A', 'B', 'C', 'D', 'E', 'F'].includes(candidateAns)) {
        attempted++;
        if (officialAns && candidateAns === officialAns) {
          correctCount++;
          isCorrect = true;
          status = 'correct';
        } else {
          wrongCount++;
          status = 'wrong';
        }
      }

      questionsResult.push({
        qNum: i,
        questionText: q?.questionText || `Question #${i}`,
        questionTextHi: q?.questionTextHi || '',
        chosenOption: candidateAns,
        correctAnswer: officialAns || 'N/A',
        isCorrect,
        status,
        explanation: q?.explanation || 'Refer to official textbook solution and exam guidelines.',
        explanationHi: q?.explanationHi || ''
      });
    }

    const unattempted = totalQuestions - attempted;
    const rawScore = (correctCount * testPositiveMarks) - (wrongCount * testNegativeMarks);
    const score = Math.max(0, Number(rawScore.toFixed(2)));
    const totalMarks = test.totalMarks !== undefined && Number(test.totalMarks) > 0 ? Number(test.totalMarks) : (totalQuestions * testPositiveMarks);
    const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;

    // Real rank and percentile from MongoDB TestAttempt records
    const filterId = test._id;
    const existingAttempts = await TestAttempt.countDocuments({ testId: filterId });
    const betterScoresCount = await TestAttempt.countDocuments({ testId: filterId, score: { $gt: score } });
    const allIndiaRank = betterScoresCount + 1;
    const totalParticipants = Math.max(1, existingAttempts + 1);
    const percentile = Number((((totalParticipants - allIndiaRank + 1) / totalParticipants) * 100).toFixed(1));

    if (req.user?.email) {
      sendTestResultEmail(req.user.email, req.user.name || studentName, {
        testTitle: `${test.title} (OMR Sheet Evaluation)`,
        score,
        totalMarks,
        accuracy,
        percentile,
        allIndiaRank,
        totalParticipants,
        correctCount,
        wrongCount,
        skippedCount: unattempted,
        timeSpentStr: 'Offline OMR Scan',
        durationMinutes: test.duration || 60
      }).catch((mailErr) => console.warn('[EmailService] OMR report email skipped:', mailErr?.message));
    }

    res.json({
      success: true,
      result: {
        testId: test._id,
        testTitle: test.title,
        examName: test.examId?.name || test.title,
        bookletSet,
        studentName,
        rollNumber,
        score,
        totalMarks,
        accuracy,
        percentile,
        allIndiaRank,
        simulatedRank: allIndiaRank,
        totalCandidates: totalParticipants,
        totalParticipants,
        correctCount,
        wrongCount,
        unattempted,
        totalQuestions,
        questionsResult
      }
    });
  } catch (err) {
    console.error('OMR Evaluation Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 3. REAL LEADERBOARD FROM MONGODB ATTEMPTS (Cached with Sub-millisecond Response)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get(['/leaderboard', '/leaderboard/:testId'], cacheEngine.middleware(15, 'leaderboard'), async (req, res) => {
  try {
    const { testId } = req.params;
    const { category } = req.query;
    const matchStage = {};
    if (testId && testId !== 'all' && mongoose.Types.ObjectId.isValid(testId)) {
      matchStage.testId = new mongoose.Types.ObjectId(testId);
    }
    if (category && category !== 'all' && category !== 'ALL') {
      matchStage.userCategory = category;
    }

    // Aggregate unique candidate attempts by highest score
    const aggregated = await TestAttempt.aggregate([
      { $match: matchStage },
      { $sort: { score: -1, accuracy: -1, timeSpentSeconds: 1 } },
      {
        $group: {
          _id: { $ifNull: ["$userId", "$userName"] },
          attemptId: { $first: "$_id" },
          userName: { $first: "$userName" },
          userAvatar: { $first: "$userAvatar" },
          userCategory: { $first: "$userCategory" },
          categoryRank: { $first: "$categoryRank" },
          score: { $max: "$score" },
          totalMarks: { $first: "$totalMarks" },
          accuracy: { $max: "$accuracy" },
          timeSpentSeconds: { $min: "$timeSpentSeconds" },
          testTitle: { $first: "$testTitle" },
          submittedAt: { $max: "$submitTime" }
        }
      },
      { $sort: { score: -1, accuracy: -1, timeSpentSeconds: 1 } },
      { $limit: 50 }
    ]);

    // 100% Real Student Leaderboard from MongoDB attempts (Deduplicated by Candidate)
    const leaderboard = aggregated.map((a, idx) => ({
      rank: idx + 1,
      attemptId: a.attemptId,
      userId: a._id,
      userName: a.userName || 'Candidate',
      userAvatar: a.userAvatar,
      userCategory: a.userCategory || 'UR',
      categoryRank: a.categoryRank || (idx + 1),
      score: a.score,
      totalMarks: a.totalMarks || 200,
      accuracy: a.accuracy || 0,
      timeSpentSeconds: a.timeSpentSeconds || 0,
      testTitle: a.testTitle || 'Official Mock Exam',
      submittedAt: a.submittedAt || new Date()
    }));

    res.json({ success: true, count: leaderboard.length, leaderboard });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 4. REAL AI PERFORMANCE COACH & TOPIC MASTERY ANALYZER
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/performance/analysis', optionalAuth, async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.json({
        success: true,
        summary: {
          totalTests: 0,
          avgScore: 0,
          avgAccuracy: 0,
          bestScore: 0,
          timePerQuestionSec: 0
        },
        strengths: [],
        weaknesses: [],
        recommendations: [],
        scoreTrend: []
      });
    }

    const ownerFilter = { userId: req.user._id };
    const attempts = await TestAttempt.find(ownerFilter)
      .select('testTitle score accuracy sectionBreakdown createdAt timeSpentSeconds answers')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    const totalAttempts = await TestAttempt.countDocuments(ownerFilter);

    if (attempts.length === 0) {
      return res.json({
        success: true,
        summary: {
          totalTests: 0,
          avgScore: 0,
          avgAccuracy: 0,
          bestScore: 0,
          timePerQuestionSec: 45
        },
        strengths: [],
        weaknesses: [],
        recommendations: [],
        scoreTrend: []
      });
    }

    const avgScore = Number((attempts.reduce((acc, a) => acc + a.score, 0) / attempts.length).toFixed(1));
    const avgAccuracy = Number((attempts.reduce((acc, a) => acc + a.accuracy, 0) / attempts.length).toFixed(1));
    const bestScore = Math.max(...attempts.map(a => a.score));

    // Section performance analysis from real attempts
    const sectionAgg = {};
    attempts.forEach(att => {
      if (Array.isArray(att.sectionBreakdown)) {
        att.sectionBreakdown.forEach(sec => {
          if (!sectionAgg[sec.sectionName]) {
            sectionAgg[sec.sectionName] = { totalScore: 0, totalMax: 0, count: 0, correct: 0, wrong: 0 };
          }
          sectionAgg[sec.sectionName].totalScore += sec.score;
          sectionAgg[sec.sectionName].totalMax += sec.maxScore;
          sectionAgg[sec.sectionName].correct += sec.correct;
          sectionAgg[sec.sectionName].wrong += sec.wrong;
          sectionAgg[sec.sectionName].count++;
        });
      }
    });

    const strengths = [];
    const weaknesses = [];

    Object.keys(sectionAgg).forEach(secName => {
      const data = sectionAgg[secName];
      const accuracy = (data.correct + data.wrong) > 0 ? (data.correct / (data.correct + data.wrong)) * 100 : 0;
      if (accuracy >= 70) {
        strengths.push({
          topic: secName,
          accuracy: Math.round(accuracy),
          status: 'Strong Mastery',
          trend: 'up'
        });
      } else {
        weaknesses.push({
          topic: secName,
          accuracy: Math.round(accuracy),
          status: 'Requires Drill',
          trend: 'down'
        });
      }
    });

    // Fetch real relevant notes from MongoDB
    const relatedNotes = await Note.find({ status: 'published' }).limit(3);

    const recommendations = weaknesses.slice(0, 2).map((w, idx) => ({
      id: `rec_${idx}`,
      type: 'practice',
      title: `Revision Drill: ${w.topic}`,
      description: `Your accuracy in ${w.topic} is ${w.accuracy}%. Review formula sheet and solve 25 high-yield MCQs.`,
      linkedNoteId: relatedNotes[idx]?._id || null,
      ctaText: 'Start Targeted Drill'
    }));

    const scoreTrend = attempts.map((a, i) => ({
      testName: a.testTitle ? a.testTitle.substring(0, 15) + '...' : `Test ${i + 1}`,
      score: a.score,
      accuracy: a.accuracy,
      date: new Date(a.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
    })).reverse();

    const totalRecordedTime = attempts.reduce((acc, a) => acc + (a.timeSpentSeconds || 0), 0);
    const totalAttemptedQs = attempts.reduce((acc, a) => acc + (a.answers ? Object.keys(a.answers).length : 0), 0);
    const realAvgTimePerQ = totalAttemptedQs > 0 ? Math.round(totalRecordedTime / totalAttemptedQs) : 45;

    res.json({
      success: true,
      summary: {
        totalTests: totalAttempts,
        avgScore,
        avgAccuracy,
        bestScore,
        timePerQuestionSec: realAvgTimePerQ
      },
      strengths,
      weaknesses,
      recommendations,
      scoreTrend
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4.5. LIST CANDIDATE ATTEMPTS FROM MONGODB (My Scorecards & Test History)
router.get(['/', '/my-attempts'], optionalAuth, async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.json({ success: true, count: 0, attempts: [] });
    }
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    const requestedId = isAdmin && req.query.userId ? req.query.userId : req.user._id;
    const filter = mongoose.Types.ObjectId.isValid(requestedId)
      ? { userId: new mongoose.Types.ObjectId(requestedId) }
      : { userId: String(requestedId) };

    const attempts = await TestAttempt.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, count: attempts.length, attempts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Single attempt detail (With Live Anti-Cheating Result Lock & Multi-ID Support)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    let attempt = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      attempt = await TestAttempt.findById(id).populate('testId').lean();
    }
    if (!attempt) {
      attempt = await TestAttempt.findOne({ 
        $or: [
          { customAttemptId: id },
          { id: id }
        ] 
      }).populate('testId').lean();
    }
    if (!attempt) {
      return res.status(404).json({ success: false, error: 'Attempt result not found' });
    }

    if (!isAttemptOwnerOrAdmin(attempt, req.user)) {
      return res.status(403).json({ success: false, error: 'Access denied to this examination attempt.' });
    }

    const test = attempt.testId || (await Test.findById(attempt.testId).lean());
    const now = new Date();
    const effectiveEnd = test?.liveEndDate || test?.endAt || null;
    const isLiveType = test?.type === 'live' || test?.status === 'live' || test?.isLive;
    const isLiveWindowStillActive = Boolean(isLiveType && effectiveEnd && now < new Date(effectiveEnd));

    if (isLiveWindowStillActive) {
      return res.json({
        success: true,
        isResultLocked: true,
        resultReleaseAt: effectiveEnd,
        message: 'Live Mock responses are securely recorded. Official solutions and All India Rank will unlock once the live testing window closes.',
        attempt: {
          _id: attempt._id,
          id: String(attempt._id),
          testId: attempt.testId,
          testTitle: attempt.testTitle,
          examName: attempt.examName,
          submitTime: attempt.submitTime,
          timeSpentSeconds: attempt.timeSpentSeconds,
          isResultLocked: true,
          resultReleaseAt: effectiveEnd
        }
      });
    }

    const formattedAttempt = {
      ...attempt,
      id: String(attempt._id)
    };

    res.json({ success: true, isResultLocked: false, attempt: formattedAttempt });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 4. REAL-TIME CLIENT-SIDE SECURITY EVENT AUDIT INGESTION (Aggregated)
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.post('/:id/security-events', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { eventType, startedAt, endedAt, durationSeconds = 0, occurrences = 1, metadata = {} } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, error: 'Invalid attempt ID format' });
    }

    const attempt = await TestAttempt.findById(id);
    if (!attempt) {
      return res.status(404).json({ success: false, error: 'Exam attempt not found' });
    }

    if (!isAttemptOwnerOrAdmin(attempt, req.user)) {
      return res.status(403).json({ success: false, error: 'Unauthorized to log events for this attempt.' });
    }

    // Risk point weight calculation matrix
    const RISK_WEIGHTS = {
      TAB_SWITCH: 15,
      FULLSCREEN_EXIT: 10,
      APP_BACKGROUND: 15,
      FACE_MISSING: 15,
      MULTIPLE_FACES: 30,
      VOICE_DETECTED: 20,
      WINDOW_BLUR: 10,
      BACK_BUTTON_ATTEMPT: 10,
      DEVTOOLS_ATTEMPT: 25
    };

    const riskPoints = (RISK_WEIGHTS[eventType] || 10) * Math.min(occurrences, 3);

    const eventRecord = {
      eventType,
      startedAt: startedAt ? new Date(startedAt) : new Date(),
      endedAt: endedAt ? new Date(endedAt) : new Date(),
      durationSeconds: Math.max(0, Number(durationSeconds) || 0),
      occurrences: Math.max(1, Number(occurrences) || 1),
      riskPoints,
      metadata
    };

    attempt.securityEvents.push(eventRecord);
    attempt.riskScore = (attempt.riskScore || 0) + riskPoints;
    attempt.warningCount = (attempt.warningCount || 0) + 1;

    // Evaluate Risk Level
    if (attempt.riskScore >= 75 || attempt.warningCount >= 5) {
      attempt.riskLevel = 'CRITICAL';
      attempt.integrityStatus = 'REQUIRES_REVIEW';
    } else if (attempt.riskScore >= 45) {
      attempt.riskLevel = 'HIGH';
      attempt.integrityStatus = 'REQUIRES_REVIEW';
    } else if (attempt.riskScore >= 20) {
      attempt.riskLevel = 'MEDIUM';
      attempt.integrityStatus = 'VERIFIED';
    } else {
      attempt.riskLevel = 'LOW';
      attempt.integrityStatus = 'VERIFIED';
    }

    if (attempt.warningCount >= 5) {
      attempt.autoSubmittedDueToViolations = true;
    }

    await attempt.save();

    res.json({
      success: true,
      warningCount: attempt.warningCount,
      riskScore: attempt.riskScore,
      riskLevel: attempt.riskLevel,
      integrityStatus: attempt.integrityStatus,
      autoSubmitTriggered: attempt.warningCount >= 5,
      message: `Security event [${eventType}] logged with ${riskPoints} risk points`
    });
  } catch (err) {
    console.error('Security event logging error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 5. GET SECURITY INTEGRITY SUMMARY FOR ATTEMPT
 * ─────────────────────────────────────────────────────────────────────────────
 */
router.get('/:id/security-summary', optionalAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid attempt ID format' });
    }
    const attempt = await TestAttempt.findById(req.params.id);
    if (!attempt) {
      return res.status(404).json({ success: false, error: 'Attempt not found' });
    }
    if (!isAttemptOwnerOrAdmin(attempt, req.user)) {
      return res.status(403).json({ success: false, error: 'Access denied to security summary.' });
    }

    const eventCounts = {};
    (attempt.securityEvents || []).forEach(e => {
      eventCounts[e.eventType] = (eventCounts[e.eventType] || 0) + 1;
    });

    res.json({
      success: true,
      summary: {
        attemptId: attempt._id,
        testTitle: attempt.testTitle,
        userName: attempt.userName,
        riskScore: attempt.riskScore || 0,
        riskLevel: attempt.riskLevel || 'LOW',
        warningCount: attempt.warningCount || 0,
        integrityStatus: attempt.integrityStatus || 'VERIFIED',
        autoSubmittedDueToViolations: attempt.autoSubmittedDueToViolations || false,
        totalEvents: (attempt.securityEvents || []).length,
        eventBreakdown: eventCounts,
        timeline: (attempt.securityEvents || []).map(e => ({
          eventType: e.eventType,
          time: e.startedAt,
          durationSeconds: e.durationSeconds,
          riskPoints: e.riskPoints
        }))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
