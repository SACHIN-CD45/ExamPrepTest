/**
 * OFFICIAL GOVERNMENT EXAM PAPER BLUEPRINT & QUESTION FACTORY
 * 
 * Implements strict, official commission exam patterns for:
 * 1. SBI Clerk (Junior Associates) & IBPS Clerk (English: 30, Quant: 35, Reasoning: 35 = 100 Qs)
 * 2. SBI PO & IBPS PO (English: 30, Quant: 35, Reasoning: 35 = 100 Qs)
 * 3. IBPS RRB Clerk (Reasoning: 40, Numerical: 40 = 80 Qs)
 * 4. UP Police Constable & SI (GK: 38, Hindi: 37, Quant: 38, Reasoning: 37 = 150 Qs, 300 Marks)
 * 5. Bihar Police Constable (CSBC) (Lang: 15, GS: 45, Science: 30, Math: 10 = 100 Qs)
 * 6. Bihar Police SI (BPSSC) (GS: 50, Science: 25, Current/Bihar: 15, Math: 10 = 100 Qs, 200 Marks)
 * 7. Railway RRB Group D & ALP (Science: 25, Math: 25, Reasoning: 30, GA: 20 = 100 Qs)
 * 8. SSC GD Constable (Reasoning: 20, GK: 20, Math: 20, Lang: 20 = 80 Qs, 160 Marks)
 * 9. SSC CGL / CHSL (Reasoning: 25, GA: 25, Quant: 25, English: 25 = 100 Qs, 200 Marks)
 */

export const EXAM_BLUEPRINTS = {
  // ── 1. BANKING CLERK (SBI CLERK / IBPS CLERK) ──
  BANK_CLERK: {
    duration: 60,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0.25,
    isSectionalTiming: true,
    sections: [
      {
        id: 'sec_english',
        name: 'English Language',
        subject: 'English Language',
        totalQuestions: 30,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      },
      {
        id: 'sec_quant',
        name: 'Quantitative Aptitude',
        subject: 'Quantitative Aptitude',
        totalQuestions: 35,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      },
      {
        id: 'sec_reasoning',
        name: 'Reasoning Ability',
        subject: 'Reasoning Ability',
        totalQuestions: 35,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      }
    ]
  },

  // ── 2. BANKING PO (SBI PO / IBPS PO) ──
  BANK_PO: {
    duration: 60,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0.25,
    isSectionalTiming: true,
    sections: [
      {
        id: 'sec_english',
        name: 'English Language',
        subject: 'English Language',
        totalQuestions: 30,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      },
      {
        id: 'sec_quant',
        name: 'Quantitative Aptitude',
        subject: 'Quantitative Aptitude',
        totalQuestions: 35,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      },
      {
        id: 'sec_reasoning',
        name: 'Reasoning Ability',
        subject: 'Reasoning Ability',
        totalQuestions: 35,
        positiveMarks: 1,
        negativeMarks: 0.25,
        durationMinutes: 20
      }
    ]
  },

  // ── 3. IBPS RRB CLERK (OFFICE ASSISTANT) ──
  BANK_RRB_CLERK: {
    duration: 45,
    totalMarks: 80,
    positiveMarks: 1,
    negativeMarks: 0.25,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_reasoning',
        name: 'Reasoning Ability',
        subject: 'Reasoning Ability',
        totalQuestions: 40,
        positiveMarks: 1,
        negativeMarks: 0.25
      },
      {
        id: 'sec_quant',
        name: 'Numerical Ability',
        subject: 'Quantitative Aptitude',
        totalQuestions: 40,
        positiveMarks: 1,
        negativeMarks: 0.25
      }
    ]
  },

  // ── 4. UP POLICE CONSTABLE & SI (UPPRPB) ──
  UP_POLICE: {
    duration: 120,
    totalMarks: 300,
    positiveMarks: 2,
    negativeMarks: 0.50,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_gk',
        name: 'General Knowledge (सामान्य ज्ञान)',
        subject: 'General Awareness',
        totalQuestions: 38,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_hindi',
        name: 'General Hindi (सामान्य हिन्दी)',
        subject: 'General Hindi (सामान्य हिंदी)',
        totalQuestions: 37,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_quant',
        name: 'Numerical & Mental Ability (संख्यात्मक योग्यता)',
        subject: 'Quantitative Aptitude',
        totalQuestions: 38,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_reasoning',
        name: 'Mental Aptitude & Reasoning (मानसिक अभिरुचि व तार्किक क्षमता)',
        subject: 'General Intelligence & Reasoning',
        totalQuestions: 37,
        positiveMarks: 2,
        negativeMarks: 0.50
      }
    ]
  },

  // ── 5. BIHAR POLICE CONSTABLE (CSBC) ──
  BIHAR_POLICE_CONSTABLE: {
    duration: 120,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_lang',
        name: 'Hindi & English (हिन्दी एवं अंग्रेजी भाषा)',
        subject: 'General Hindi (सामान्य हिंदी)',
        totalQuestions: 15,
        positiveMarks: 1,
        negativeMarks: 0
      },
      {
        id: 'sec_gs',
        name: 'Social Studies & Bihar GK (इतिहास, भूगोल, नागरिक शास्त्र)',
        subject: 'Bihar Special GK & History',
        totalQuestions: 45,
        positiveMarks: 1,
        negativeMarks: 0
      },
      {
        id: 'sec_sci',
        name: 'General Science (भौतिकी, रसायन, जीव विज्ञान)',
        subject: 'General Science (Physics, Chem, Bio)',
        totalQuestions: 30,
        positiveMarks: 1,
        negativeMarks: 0
      },
      {
        id: 'sec_math',
        name: 'Elementary Mathematics (प्रारंभिक गणित)',
        subject: 'Quantitative Aptitude',
        totalQuestions: 10,
        positiveMarks: 1,
        negativeMarks: 0
      }
    ]
  },

  // ── 6. BIHAR POLICE SI (BPSSC) ──
  BIHAR_POLICE_SI: {
    duration: 120,
    totalMarks: 200,
    positiveMarks: 2,
    negativeMarks: 0.20,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_gs',
        name: 'General Studies & Social Sciences',
        subject: 'General Awareness',
        totalQuestions: 50,
        positiveMarks: 2,
        negativeMarks: 0.20
      },
      {
        id: 'sec_sci',
        name: 'General Science & Environment',
        subject: 'General Science (Physics, Chem, Bio)',
        totalQuestions: 25,
        positiveMarks: 2,
        negativeMarks: 0.20
      },
      {
        id: 'sec_current',
        name: 'Current Affairs & Bihar Special',
        subject: 'Bihar Special GK & History',
        totalQuestions: 15,
        positiveMarks: 2,
        negativeMarks: 0.20
      },
      {
        id: 'sec_math',
        name: 'Mental Ability & Math',
        subject: 'Quantitative Aptitude',
        totalQuestions: 10,
        positiveMarks: 2,
        negativeMarks: 0.20
      }
    ]
  },

  // ── 7. RAILWAY RRB GROUP D & ALP / NTPC ──
  RAILWAY_RRB: {
    duration: 90,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0.33,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_sci',
        name: 'General Science (भौतिकी, रसायन, जीव विज्ञान)',
        subject: 'General Science (Physics, Chem, Bio)',
        totalQuestions: 25,
        positiveMarks: 1,
        negativeMarks: 0.33
      },
      {
        id: 'sec_math',
        name: 'Mathematics (गणित)',
        subject: 'Quantitative Aptitude',
        totalQuestions: 25,
        positiveMarks: 1,
        negativeMarks: 0.33
      },
      {
        id: 'sec_reasoning',
        name: 'General Intelligence & Reasoning (तार्किक क्षमता)',
        subject: 'General Intelligence & Reasoning',
        totalQuestions: 30,
        positiveMarks: 1,
        negativeMarks: 0.33
      },
      {
        id: 'sec_ga',
        name: 'General Awareness & Current Affairs (सामान्य जागरूकता)',
        subject: 'General Awareness',
        totalQuestions: 20,
        positiveMarks: 1,
        negativeMarks: 0.33
      }
    ]
  },

  // ── 8. SSC GD CONSTABLE ──
  SSC_GD: {
    duration: 60,
    totalMarks: 160,
    positiveMarks: 2,
    negativeMarks: 0.50,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_reasoning',
        name: 'General Intelligence & Reasoning',
        subject: 'General Intelligence & Reasoning',
        totalQuestions: 20,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_gk',
        name: 'General Knowledge & General Awareness',
        subject: 'General Awareness',
        totalQuestions: 20,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_math',
        name: 'Elementary Mathematics',
        subject: 'Quantitative Aptitude',
        totalQuestions: 20,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_lang',
        name: 'English / Hindi Language',
        subject: 'General Hindi (सामान्य हिंदी)',
        totalQuestions: 20,
        positiveMarks: 2,
        negativeMarks: 0.50
      }
    ]
  },

  // ── 9. SSC CGL / CHSL (TIER 1) ──
  SSC_CGL: {
    duration: 60,
    totalMarks: 200,
    positiveMarks: 2,
    negativeMarks: 0.50,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_reasoning',
        name: 'General Intelligence & Reasoning',
        subject: 'General Intelligence & Reasoning',
        totalQuestions: 25,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_gk',
        name: 'General Awareness',
        subject: 'General Awareness',
        totalQuestions: 25,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_quant',
        name: 'Quantitative Aptitude',
        subject: 'Quantitative Aptitude',
        totalQuestions: 25,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_english',
        name: 'English Comprehension',
        subject: 'English Comprehension',
        totalQuestions: 25,
        positiveMarks: 2,
        negativeMarks: 0.50
      }
    ]
  },

  // ── 10. GENERAL / UNIVERSITY / FOUNDATION DEFAULT ──
  DEFAULT_CBT: {
    duration: 60,
    totalMarks: 100,
    positiveMarks: 2,
    negativeMarks: 0.50,
    isSectionalTiming: false,
    sections: [
      {
        id: 'sec_core',
        name: 'Core Subject & Technical Knowledge',
        subject: 'General Studies',
        totalQuestions: 30,
        positiveMarks: 2,
        negativeMarks: 0.50
      },
      {
        id: 'sec_aptitude',
        name: 'General Mental Ability & Reasoning',
        subject: 'General Intelligence & Reasoning',
        totalQuestions: 20,
        positiveMarks: 2,
        negativeMarks: 0.50
      }
    ]
  }
};

/**
 * Determine the official blueprint key for a given test
 */
export function resolveBlueprintForTest(testTitle, examName) {
  const combined = ((testTitle || '') + ' ' + (examName || '')).toLowerCase();

  if (combined.includes('sbi clerk') || (combined.includes('sbi') && combined.includes('clerk')) || combined.includes('ibps clerk')) {
    return 'BANK_CLERK';
  }
  if (combined.includes('sbi po') || (combined.includes('sbi') && combined.includes('po')) || combined.includes('ibps po')) {
    return 'BANK_PO';
  }
  if (combined.includes('rrb clerk') || combined.includes('office assistant') || combined.includes('ibps rrb')) {
    return 'BANK_RRB_CLERK';
  }
  if (combined.includes('up police') || combined.includes('upprpb') || combined.includes('upsi')) {
    return 'UP_POLICE';
  }
  if (combined.includes('csbc') || (combined.includes('bihar police') && combined.includes('constable'))) {
    return 'BIHAR_POLICE_CONSTABLE';
  }
  if (combined.includes('bpssc') || (combined.includes('bihar police') && (combined.includes('si') || combined.includes('sub inspector')))) {
    return 'BIHAR_POLICE_SI';
  }
  if (combined.includes('railway') || combined.includes('rrb') || combined.includes('group d') || combined.includes('alp') || combined.includes('ntpc')) {
    return 'RAILWAY_RRB';
  }
  if (combined.includes('ssc gd') || combined.includes('gd constable')) {
    return 'SSC_GD';
  }
  if (combined.includes('cgl') || combined.includes('chsl') || (combined.includes('ssc') && !combined.includes('gd'))) {
    return 'SSC_CGL';
  }

  return 'DEFAULT_CBT';
}
