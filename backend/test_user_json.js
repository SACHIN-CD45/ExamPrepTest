// Test script to diagnose the exact user JSON parsing and staging ingestion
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
          "passage": "In recent years, the Indian financial landscape has undergone a monumental shift...",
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

console.log("Testing user JSON parsing...");
console.log("Raw questions length:", userJson.sections[0].questions.length);
console.log("Question prompt:", userJson.sections[0].questions[0].question);
console.log("Options type:", typeof userJson.sections[0].questions[0].options, Array.isArray(userJson.sections[0].questions[0].options));
console.log("Correct option:", userJson.sections[0].questions[0].correct_option);
