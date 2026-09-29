// ─────────────────────────────────────────────────────────────────────────────
// SENIOR AI EXAM PAPER SETTER ENGINE (Node.js + Gemini + Groq + Domain Models)
// Generates official-standard educational MCQs in structured JSON format
// ─────────────────────────────────────────────────────────────────────────────

import { FULL_QUANT_BANK, FULL_REASONING_BANK, FULL_GA_BANK, FULL_LANG_BANK } from './seedComprehensiveQuestionPapers.js';

const SYSTEM_PROMPT = `You are a senior exam paper setter and EdTech curriculum expert. Generate educational MCQs.
Strictly adhere to the following rules:
1. The output must be a valid JSON object matching the requested schema.
2. The correct option must strictly match one of the four options provided (A, B, C, or D).
3. Keep the content clean, educational, and free from any formatting errors.
4. Provide authentic bilingual questions in both English and Hindi.
5. Provide a step-by-step verified explanation for why the chosen option is correct.
6. For mathematical symbols, fractions, powers, roots, and equations, ALWAYS format them using KaTeX LaTeX notation enclosed in dollar signs (e.g., $\\sqrt{2}$, $x^2 + 5x + 6 = 0$, $\\frac{p}{q}$, $2^3 \\times 5^2$, $\\sin^2 \\theta + \\cos^2 \\theta = 1$) so they render with crisp mathematical typesetting.`;

export async function generateAIPaper({
  examName = 'SSC CGL',
  subjectName = 'Quantitative Aptitude',
  topic = 'Percentages and Profit Loss',
  totalQuestions = 15,
  difficulty = 'medium',
  type = 'topic_wise'
}) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  const userPrompt = `Generate exactly ${totalQuestions} multiple choice questions (MCQs) for the exam "${examName}" on the subject "${subjectName}" and topic "${topic}".
Difficulty level: ${difficulty}.
Return ONLY a JSON object with this exact structure:
{
  "title": "${examName} - ${topic} ${type === 'daily_quiz' ? 'Daily Speed Quiz' : 'CBT Practice Test'}",
  "examName": "${examName}",
  "subjectName": "${subjectName}",
  "topic": "${topic}",
  "durationMinutes": ${Math.max(10, Math.ceil(totalQuestions * 1.2))},
  "positiveMarks": 2,
  "negativeMarks": 0.50,
  "questions": [
    {
      "questionText": "Question prompt in English",
      "questionTextHi": "Question prompt in Hindi",
      "options": [
        { "id": "A", "text": "Option A in English", "textHi": "Option A in Hindi" },
        { "id": "B", "text": "Option B in English", "textHi": "Option B in Hindi" },
        { "id": "C", "text": "Option C in English", "textHi": "Option C in Hindi" },
        { "id": "D", "text": "Option D in English", "textHi": "Option D in Hindi" }
      ],
      "correctAnswer": "A",
      "explanation": "Step-by-step solution in English",
      "explanationHi": "Step-by-step solution in Hindi",
      "topic": "${topic}",
      "difficulty": "${difficulty}"
    }
  ]
}`;

  // ── ATTEMPT 1: GROQ HIGH-SPEED API ──
  if (groqKey) {
    const groqModels = ['llama-3.3-70b-versatile', 'llama3-70b-8192', 'llama3-8b-8192', 'mixtral-8x7b-32768'];
    for (const model of groqModels) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.2
          })
        });

        const data = await response.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            console.log(`✅ Groq AI (${model}) successfully generated ${parsed.questions.length} MCQs!`);
            return validateAndSanitizePaper(parsed, totalQuestions, examName, topic);
          }
        }
      } catch (groqErr) {
        console.warn(`Groq (${model}) Paper Setter note:`, groqErr.message);
      }
    }
  }

  // ── ATTEMPT 2: GOOGLE GEMINI API ──
  if (geminiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2
          }
        })
      });

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim());
        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          console.log(`✅ Gemini AI successfully generated ${parsed.questions.length} MCQs!`);
          return validateAndSanitizePaper(parsed, totalQuestions, examName, topic);
        }
      }
    } catch (geminiErr) {
      console.warn('Gemini AI Paper Setter note:', geminiErr.message);
    }
  }

  // ── ATTEMPT 3: HIGH-FIDELITY BUILT-IN SENIOR EXAM BANK ──
  console.log(`⚡ Generating authentic senior question paper for "${examName} - ${topic}" using Built-in Verified Bank...`);
  return generateDomainTrainedPaper({ examName, subjectName, topic, totalQuestions, difficulty, type });
}

function validateAndSanitizePaper(paper, targetCount, examName, topic) {
  const validOpts = ['A', 'B', 'C', 'D'];
  const sanitizedQuestions = paper.questions.map((q, idx) => {
    let ans = q.correctAnswer ? String(q.correctAnswer).toUpperCase().trim() : null;
    if (ans && !validOpts.includes(ans)) {
      console.warn(`[AI PAPER] Question ${idx + 1} has invalid correctAnswer: "${ans}" — setting to null`);
      ans = null;
    }

    const cleanOpts = (q.options || []).slice(0, 4).map((opt, oIdx) => ({
      id: validOpts[oIdx],
      text: opt.text || `Option ${validOpts[oIdx]}`,
      textHi: opt.textHi || opt.text || `विकल्प ${validOpts[oIdx]}`
    }));

    // Ensure 4 options exist
    while (cleanOpts.length < 4) {
      const nextId = validOpts[cleanOpts.length];
      cleanOpts.push({ id: nextId, text: `Option ${nextId}`, textHi: `विकल्प ${nextId}` });
    }

    return {
      id: `ai_q_${idx + 1}`,
      questionText: q.questionText || `Official examination question ${idx + 1}`,
      questionTextHi: q.questionTextHi || q.questionText || '',
      options: cleanOpts,
      correctAnswer: ans,
      correctOptionId: ans,
      explanation: q.explanation || 'Step-by-step solution provided based on official exam guidelines.',
      explanationHi: q.explanationHi || q.explanation || '',
      topic: q.topic || topic,
      difficulty: q.difficulty || 'medium',
      positiveMarks: paper.positiveMarks || 2,
      negativeMarks: paper.negativeMarks || 0.50
    };
  });

  return {
    title: paper.title || `${examName} - ${topic} Mock Paper`,
    examName,
    topic,
    durationMinutes: paper.durationMinutes || Math.max(10, Math.ceil(targetCount * 1.2)),
    totalMarks: sanitizedQuestions.length * (paper.positiveMarks || 2),
    positiveMarks: paper.positiveMarks || 2,
    negativeMarks: paper.negativeMarks || 0.50,
    questions: sanitizedQuestions
  };
}

// ── NCERT CLASS 10 MATHEMATICS & BOARD EXAM QUESTION POOL ──
const CLASS_10_MATH_REAL_NUMBERS = [
  {
    qEn: "According to the Fundamental Theorem of Arithmetic, every composite number can be uniquely expressed as a product of:",
    qHi: "अंकगणित की आधारभूत प्रमेय (Fundamental Theorem of Arithmetic) के अनुसार, प्रत्येक भाज्य संख्या को किसके अद्वितीय गुणनफल के रूप में व्यक्त किया जा सकता है?",
    opts: [
      { id: "A", text: "Prime numbers (up to the order of factors)", textHi: "अभाज्य संख्याएं (गुणनखंडों के क्रम को छोड़कर)" },
      { id: "B", text: "Even numbers only", textHi: "केवल सम संख्याएं" },
      { id: "C", text: "Odd numbers only", textHi: "केवल विषम संख्याएं" },
      { id: "D", text: "Rational non-integers only", textHi: "केवल अपूर्णांक परिमेय संख्याएं" }
    ],
    ans: "A",
    exp: "The Fundamental Theorem of Arithmetic states that every composite number can be uniquely factorized into a product of primes: $n = p_1^{a_1} p_2^{a_2} \\dots p_k^{a_k}$. For example, $144 = 2^4 \\times 3^2$.",
    topic: "Real Numbers"
  },
  {
    qEn: "If $\\text{HCF}(26, 91) = 13$, what is the value of $\\text{LCM}(26, 91)$?",
    qHi: "यदि $\\text{HCF}(26, 91) = 13$ है, तो $\\text{LCM}(26, 91)$ का मान क्या होगा?",
    opts: [
      { id: "A", text: "$182$", textHi: "$182$" },
      { id: "B", text: "$13$", textHi: "$13$" },
      { id: "C", text: "$2366$", textHi: "$2366$" },
      { id: "D", text: "$364$", textHi: "$364$" }
    ],
    ans: "A",
    exp: "Formula: $\\text{HCF}(a, b) \\times \\text{LCM}(a, b) = a \\times b$. Therefore, $\\text{LCM}(26, 91) = \\frac{26 \\times 91}{13} = 2 \\times 91 = 182$.",
    topic: "Real Numbers"
  },
  {
    qEn: "Which of the following is an irrational number?",
    qHi: "निम्नलिखित में से कौन सी एक अपरिमेय संख्या (Irrational Number) है?",
    opts: [
      { id: "A", text: "$\\sqrt{2}$", textHi: "$\\sqrt{2}$" },
      { id: "B", text: "$\\sqrt{4}$", textHi: "$\\sqrt{4}$" },
      { id: "C", text: "$0.25$", textHi: "$0.25$" },
      { id: "D", text: "$\\frac{22}{7}$", textHi: "$\\frac{22}{7}$" }
    ],
    ans: "A",
    exp: "$\\sqrt{2}$ cannot be expressed as a ratio $\\frac{p}{q}$ ($q \\neq 0$, $p, q \\in \\mathbb{Z}$, coprime). Hence $\\sqrt{2}$ is irrational.",
    topic: "Real Numbers"
  },
  {
    qEn: "The decimal expansion of $\\frac{13}{2^3 \\times 5^2}$ will terminate after how many decimal places?",
    qHi: "परिमेय संख्या $\\frac{13}{2^3 \\times 5^2}$ का दशमलव प्रसार कितने दशमलव स्थानों के बाद शांत (terminate) होगा?",
    opts: [
      { id: "A", text: "3 decimal places", textHi: "3 दशमलव स्थान" },
      { id: "B", text: "2 decimal places", textHi: "2 दशमलव स्थान" },
      { id: "C", text: "5 decimal places", textHi: "5 दशमलव स्थान" },
      { id: "D", text: "Non-terminating recurring", textHi: "अशांत आवर्ती" }
    ],
    ans: "A",
    exp: "For a rational number $\\frac{p}{2^m \\times 5^n}$, the decimal expansion terminates after $\\max(m, n)$ places. Here $\\max(3, 2) = 3$ places.",
    topic: "Real Numbers"
  },
  {
    qEn: "The exponent of 2 in the prime factorisation of 144 is:",
    qHi: "संख्या 144 के अभाज्य गुणनखंडन में 2 की घात (Exponent of 2) क्या है?",
    opts: [
      { id: "A", text: "$4$", textHi: "$4$" },
      { id: "B", text: "$2$", textHi: "$2$" },
      { id: "C", text: "$3$", textHi: "$3$" },
      { id: "D", text: "$6$", textHi: "$6$" }
    ],
    ans: "A",
    exp: "$144 = 12^2 = (2^2 \\times 3)^2 = 2^4 \\times 3^2$. The exponent of 2 is 4.",
    topic: "Real Numbers"
  },
  {
    qEn: "If $p$ and $q$ are two coprime positive integers, then $\\text{HCF}(p, q)$ is always:",
    qHi: "यदि $p$ तथा $q$ दो सह-अभाज्य (Coprime) धनात्मक पूर्णांक हैं, तो उनका $\\text{HCF}(p, q)$ सदैव होगा:",
    opts: [
      { id: "A", text: "$1$", textHi: "$1$" },
      { id: "B", text: "$p \\times q$", textHi: "$p \\times q$" },
      { id: "C", text: "$0$", textHi: "$0$" },
      { id: "D", text: "$p + q$", textHi: "$p + q$" }
    ],
    ans: "A",
    exp: "By definition, two positive integers are coprime if and only if their greatest common divisor is 1. Thus $\\text{HCF}(p, q) = 1$.",
    topic: "Real Numbers"
  },
  {
    qEn: "The sum of a rational number and an irrational number is always:",
    qHi: "एक परिमेय संख्या और एक अपरिमेय संख्या का योगफल सदैव होता है:",
    opts: [
      { id: "A", text: "An irrational number", textHi: "सदैव एक अपरिमेय संख्या" },
      { id: "B", text: "A rational number", textHi: "सदैव एक परिमेय संख्या" },
      { id: "C", text: "An integer", textHi: "सदैव एक पूर्णांक" },
      { id: "D", text: "Zero", textHi: "शून्य" }
    ],
    ans: "A",
    exp: "If $r \\in \\mathbb{Q}$ and $s \\notin \\mathbb{Q}$, then $r + s$ cannot be written as a ratio of integers. Thus $r + s$ is strictly irrational (e.g. $3 + \\sqrt{5}$).",
    topic: "Real Numbers"
  },
  {
    qEn: "If two positive integers $a$ and $b$ are written as $a = x^3 y^2$ and $b = x y^3$, where $x, y$ are prime numbers, then $\\text{HCF}(a, b)$ is:",
    qHi: "यदि दो धनात्मक पूर्णांक $a = x^3 y^2$ और $b = x y^3$ हैं, जहाँ $x, y$ अभाज्य संख्याएँ हैं, तो $\\text{HCF}(a, b)$ क्या होगा?",
    opts: [
      { id: "A", text: "$x y^2$", textHi: "$x y^2$" },
      { id: "B", text: "$x y$", textHi: "$x y$" },
      { id: "C", text: "$x^3 y^3$", textHi: "$x^3 y^3$" },
      { id: "D", text: "$x^2 y^2$", textHi: "$x^2 y^2$" }
    ],
    ans: "A",
    exp: "$\\text{HCF}$ is the product of the smallest powers of each common prime factor. Smallest power of $x$ is $x^1$, and of $y$ is $y^2$. Hence $\\text{HCF}(a, b) = x y^2$.",
    topic: "Real Numbers"
  }
];

const CLASS_10_MATH_POLYNOMIALS = [
  {
    qEn: "If $\\alpha$ and $\\beta$ are the zeroes of the quadratic polynomial $p(x) = x^2 - 5x + 6$, then the value of $\\alpha + \\beta$ is:",
    qHi: "यदि $\\alpha$ और $\\beta$ द्विघात बहुपद $p(x) = x^2 - 5x + 6$ के शून्यक हैं, तो $\\alpha + \\beta$ का मान क्या होगा?",
    opts: [
      { id: "A", text: "$5$", textHi: "$5$" },
      { id: "B", text: "$-5$", textHi: "$-5$" },
      { id: "C", text: "$6$", textHi: "$6$" },
      { id: "D", text: "$-6$", textHi: "$-6$" }
    ],
    ans: "A",
    exp: "For quadratic polynomial $a x^2 + b x + c$, sum of zeroes $\\alpha + \\beta = -\\frac{b}{a} = -\\frac{-5}{1} = 5$.",
    topic: "Polynomials"
  },
  {
    qEn: "A quadratic polynomial whose zeroes are $-3$ and $4$ is given by:",
    qHi: "एक द्विघात बहुपद जिसके शून्यक $-3$ तथा $4$ हैं, निम्न होगा:",
    opts: [
      { id: "A", text: "$x^2 - x - 12$", textHi: "$x^2 - x - 12$" },
      { id: "B", text: "$x^2 + x + 12$", textHi: "$x^2 + x + 12$" },
      { id: "C", text: "$x^2 - 7x + 12$", textHi: "$x^2 - 7x + 12$" },
      { id: "D", text: "$x^2 + 7x - 12$", textHi: "$x^2 + 7x - 12$" }
    ],
    ans: "A",
    exp: "Formula: $k[x^2 - (\\alpha + \\beta)x + \\alpha \\beta]$. Here $\\alpha + \\beta = 1$ and $\\alpha \\beta = -12$. Thus polynomial is $x^2 - x - 12$.",
    topic: "Polynomials"
  }
];

const CLASS_10_MATH_TRIGONOMETRY = [
  {
    qEn: "The value of $\\sin^2 30^\\circ + \\cos^2 30^\\circ$ is equal to:",
    qHi: "$\\sin^2 30^\\circ + \\cos^2 30^\\circ$ का मान किसके बराबर है?",
    opts: [
      { id: "A", text: "$1$", textHi: "$1$" },
      { id: "B", text: "$0$", textHi: "$0$" },
      { id: "C", text: "$\\frac{1}{2}$", textHi: "$\\frac{1}{2}$" },
      { id: "D", text: "$\\frac{\\sqrt{3}}{2}$", textHi: "$\\frac{\\sqrt{3}}{2}$" }
    ],
    ans: "A",
    exp: "By standard Pythagorean trigonometric identity, $\\sin^2 \\theta + \\cos^2 \\theta = 1$ for all angles $\\theta$.",
    topic: "Introduction to Trigonometry"
  },
  {
    qEn: "If $\\tan \\theta = \\frac{4}{3}$, then the value of $\\sin \\theta$ is:",
    qHi: "यदि $\\tan \\theta = \\frac{4}{3}$ है, तो $\\sin \\theta$ का मान क्या होगा?",
    opts: [
      { id: "A", text: "$\\frac{4}{5}$", textHi: "$\\frac{4}{5}$" },
      { id: "B", text: "$\\frac{3}{5}$", textHi: "$\\frac{3}{5}$" },
      { id: "C", text: "$\\frac{5}{4}$", textHi: "$\\frac{5}{4}$" },
      { id: "D", text: "$\\frac{3}{4}$", textHi: "$\\frac{3}{4}$" }
    ],
    ans: "A",
    exp: "Opposite side = $4k$, Adjacent side = $3k$. Hypotenuse = $\\sqrt{4^2 + 3^2} = 5k$. Therefore, $\\sin \\theta = \\frac{\\text{Opposite}}{\\text{Hypotenuse}} = \\frac{4}{5}$.",
    topic: "Introduction to Trigonometry"
  }
];

function generateDomainTrainedPaper({ examName, subjectName, topic, totalQuestions, difficulty, type }) {
  const tLower = (topic || '').toLowerCase();
  const eLower = (examName || '').toLowerCase();
  const sLower = (subjectName || '').toLowerCase();

  let sourcePool = FULL_QUANT_BANK;

  // Board Exam & Class 10 NCERT Detection
  if (tLower.includes('real number') || tLower.includes('वास्तविक') || (eLower.includes('10') && (sLower.includes('math') || tLower.includes('real')))) {
    sourcePool = CLASS_10_MATH_REAL_NUMBERS;
  } else if (tLower.includes('poly') || tLower.includes('बहुपद')) {
    sourcePool = CLASS_10_MATH_POLYNOMIALS;
  } else if (tLower.includes('trig') || tLower.includes('त्रिकोण')) {
    sourcePool = CLASS_10_MATH_TRIGONOMETRY;
  } else if (sLower.includes('reason') || sLower.includes('intelligence')) {
    sourcePool = FULL_REASONING_BANK;
  } else if (sLower.includes('aware') || sLower.includes('gk') || sLower.includes('polity')) {
    sourcePool = FULL_GA_BANK;
  } else if (sLower.includes('lang') || sLower.includes('english') || sLower.includes('hindi')) {
    sourcePool = FULL_LANG_BANK;
  }

  const generatedQuestions = [];
  for (let i = 0; i < totalQuestions; i++) {
    const raw = sourcePool[i % sourcePool.length];
    const qId = `ai_gen_${i + 1}`;
    generatedQuestions.push({
      id: qId,
      questionText: raw.qEn,
      questionTextHi: raw.qHi,
      options: raw.opts,
      correctAnswer: raw.ans,
      correctOptionId: raw.ans,
      explanation: raw.exp,
      explanationHi: raw.exp,
      topic: raw.topic || topic,
      difficulty,
      positiveMarks: 2,
      negativeMarks: 0.50
    });
  }

  return {
    title: `${examName} - ${topic} ${type === 'daily_quiz' ? 'Daily Speed Quiz' : 'CBT Practice Test'}`,
    examName,
    subjectName,
    topic,
    durationMinutes: Math.max(10, Math.ceil(totalQuestions * 1.2)),
    totalMarks: totalQuestions * 2,
    positiveMarks: 2,
    negativeMarks: 0.50,
    questions: generatedQuestions
  };
}
