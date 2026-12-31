// Hyper-Personalized Goal Engine for Examlyn Platform

export interface TargetGoal {
  examId: string;
  examName: string;
  state?: string;
  category?: string;
}

/**
 * Clean & normalize a string for fuzzy token matching
 */
function clean(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/[()[\]{}_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasWord(text: string, word: string): boolean {
  return new RegExp(`\\b${word}\\b`, 'i').test(text);
}

/**
 * Intelligent matcher to check if a test, note, exam, or syllabus matches candidate's active goal
 */
export function isGoalMatch(
  targetGoal: TargetGoal | null | undefined,
  entity: {
    title?: string;
    name?: string;
    examName?: string;
    category?: string;
    subject?: string;
    subjectName?: string;
    topic?: string;
    description?: string;
    examId?: any;
    examIds?: any[];
  }
): boolean {
  if (!targetGoal || !targetGoal.examId || targetGoal.examId === 'all') {
    return true;
  }

  const targetId = String(targetGoal.examId || '').toLowerCase().trim();

  // ── 0. DIRECT DATABASE ID MATCHING (Super Admin Explicit Links) ──
  // If entity has an explicit examId (like in Tests):
  if (entity.examId) {
    const rawExamId = typeof entity.examId === 'object' ? (entity.examId._id || entity.examId.id) : entity.examId;
    const rawExamSlug = typeof entity.examId === 'object' && entity.examId.slug ? String(entity.examId.slug).toLowerCase() : '';
    const entityExamIdStr = String(rawExamId || '').toLowerCase().trim();
    const entityExamName = typeof entity.examId === 'object' && entity.examId.name ? String(entity.examId.name).toLowerCase().trim() : '';

    // Direct match by ObjectId or Slug
    if (entityExamIdStr === targetId || (rawExamSlug && rawExamSlug === targetId)) {
      return true;
    }

    // Secondary name match: Even if ObjectIds differ, check if the exam names match
    // This handles cases where the same logical exam exists with different ObjectIds
    // (e.g., auto-created during ingestion vs manually created by SuperAdmin)
    if (entityExamIdStr.match(/^[0-9a-fA-F]{24}$/) && targetId.match(/^[0-9a-fA-F]{24}$/) && entityExamIdStr !== targetId) {
      const goalNameLower = clean(targetGoal.examName);
      const entityExamNameLower = entityExamName || clean(entity.examName || '');
      
      // If exam names substantially overlap, treat as same goal (prevents false 'Other Goal' badges)
      if (goalNameLower && entityExamNameLower) {
        const goalTokens = goalNameLower.split(/\s+/).filter(w => w.length >= 3);
        const entityTokens = entityExamNameLower.split(/\s+/).filter(w => w.length >= 3);
        const matchCount = goalTokens.filter(t => entityTokens.some(et => et.includes(t) || t.includes(et))).length;
        
        // If 50%+ significant tokens match, consider same exam
        if (goalTokens.length > 0 && matchCount >= Math.ceil(goalTokens.length * 0.5)) {
          return true;
        }
      }
      
      // Only hard-block if names are clearly different
      return false;
    }
  }

  // If entity has an explicit examIds array (like in Notes):
  if (Array.isArray(entity.examIds) && entity.examIds.length > 0) {
    const matched = entity.examIds.some((e: any) => {
      const eId = typeof e === 'object' ? String(e._id || e.id || '') : String(e);
      const eSlug = typeof e === 'object' && e.slug ? String(e.slug).toLowerCase() : '';
      const cleanEId = eId.toLowerCase().trim();
      return cleanEId === targetId || (eSlug && eSlug === targetId);
    });

    if (matched) return true;

    // If note has explicit 24-char ObjectIds and targetId is also an ObjectId, but none matched:
    const hasHexIds = entity.examIds.some((e: any) => {
      const eId = typeof e === 'object' ? String(e._id || e.id || '') : String(e);
      return eId.trim().match(/^[0-9a-fA-F]{24}$/);
    });
    if (hasHexIds && targetId.match(/^[0-9a-fA-F]{24}$/)) {
      return false;
    }
  }

  const goalName = clean(targetGoal.examName);
  
  const entityTitle = clean(entity.title || entity.name || '');
  const entityExam = clean(entity.examName || '');
  const entityCategory = clean(entity.category || '');
  const entitySubject = clean(entity.subject || entity.subjectName || '');
  const entityTopic = clean(entity.topic || '');
  const entityDesc = clean(entity.description || '');

  const combinedEntity = `${entityTitle} ${entityExam} ${entityCategory} ${entitySubject} ${entityTopic} ${entityDesc}`.trim();

  // 1. Hard Domain Barrier: School vs Govt / Recruitment
  const isGoalSchool = /\b(class\s*(8|9|10|11|12)|(8|9|10|11|12)th|school|matric|inter|intermediate|cbse|icse|bseb|upmsp|mpbse|rbse|bihar board|up board|mp board|rajasthan board|board exam)\b/i.test(goalName);
  const isEntityGovtRecruitment = /\b(railway|railways|rrb|ntpc|group d|alp|sbi|ibps|rbi|bank|banking|clerk|po|ssc|cgl|chsl|mts|gd constable|police|constable|daroga|si|bpssc|csbc|upprpb|bpsc|upsc|uppsc|mppsc|cds|nda|army|navy|airforce|ctet|tet|up tet|stet)\b/i.test(combinedEntity);

  // If a student's goal is School (e.g. Class 8th / 9th / 10th / 11th / 12th), NEVER show Railway/Banking/Police/SSC!
  if (isGoalSchool && isEntityGovtRecruitment) return false;
  // If a student's goal is Govt Exam, don't show School classes
  if (!isGoalSchool && /\b(class\s*(8|9|10|11|12)|(8|9|10|11|12)th|matric|bseb|upmsp|mpbse|rbse)\b/i.test(combinedEntity)) return false;

  // 1B. Hard Domain Barrier: Police vs Non-Police
  const isEntityPolice = combinedEntity.includes('police') || combinedEntity.includes('csbc') || combinedEntity.includes('upprpb') || combinedEntity.includes('bpssc') || combinedEntity.includes('daroga');
  const isGoalPolice = goalName.includes('police') || goalName.includes('csbc') || goalName.includes('upprpb') || goalName.includes('bpssc');

  if (isEntityPolice && !isGoalPolice) return false;
  if (!isEntityPolice && isGoalPolice) return false;

  // Specific State Police Isolation
  if (isGoalPolice) {
    // Bihar Police (CSBC / BPSSC)
    if (goalName.includes('bihar') || goalName.includes('csbc') || goalName.includes('bpssc')) {
      if (combinedEntity.includes('up police') || combinedEntity.includes('uttar pradesh') || combinedEntity.includes('mp police') || combinedEntity.includes('delhi police') || combinedEntity.includes('rajasthan police')) return false;
      return combinedEntity.includes('bihar') || combinedEntity.includes('csbc') || combinedEntity.includes('bpssc') || combinedEntity.includes('police');
    }

    // UP Police (UPPRPB / UPSI)
    if (goalName.includes('up police') || goalName.includes('upsi') || goalName.includes('upprpb') || goalName.includes('uttar pradesh')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('csbc') || combinedEntity.includes('mp police') || combinedEntity.includes('delhi police')) return false;
      return combinedEntity.includes('up') || combinedEntity.includes('uttar pradesh') || combinedEntity.includes('upprpb') || combinedEntity.includes('upsi') || combinedEntity.includes('police');
    }

    // Delhi Police
    if (goalName.includes('delhi police') || goalName.includes('delhi')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('up police') || combinedEntity.includes('mp police')) return false;
      return combinedEntity.includes('delhi') || combinedEntity.includes('police');
    }
  }

  // 1C. Specific Class-Level Strict Isolation:
  // Class 9th:
  if (goalName.includes('class 9') || goalName.includes('9th')) {
    if (combinedEntity.includes('class 10') || combinedEntity.includes('10th') || combinedEntity.includes('matric') || combinedEntity.includes('class 11') || combinedEntity.includes('class 12') || combinedEntity.includes('inter')) return false;
    return combinedEntity.includes('class 9') || combinedEntity.includes('9th') || combinedEntity.includes('foundation') || combinedEntity.includes('ncert 9');
  }

  // Class 10th (Matric):
  if (goalName.includes('class 10') || goalName.includes('10th') || goalName.includes('matric')) {
    if (combinedEntity.includes('class 8') || combinedEntity.includes('class 9') || combinedEntity.includes('9th') || combinedEntity.includes('class 11') || combinedEntity.includes('class 12') || combinedEntity.includes('inter')) return false;

    if (goalName.includes('bihar') || goalName.includes('bseb')) {
      if (combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('mp board') || combinedEntity.includes('mpbse') || combinedEntity.includes('rajasthan') || combinedEntity.includes('rbse') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('class 10') || combinedEntity.includes('10th') || combinedEntity.includes('matric') || combinedEntity.includes('bseb') || combinedEntity.includes('bihar');
    }

    if (goalName.includes('up board') || goalName.includes('upmsp')) {
      if (combinedEntity.includes('bihar board') || combinedEntity.includes('bseb') || combinedEntity.includes('mp board') || combinedEntity.includes('mpbse') || combinedEntity.includes('rajasthan') || combinedEntity.includes('rbse') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('class 10') || combinedEntity.includes('10th') || combinedEntity.includes('matric') || combinedEntity.includes('upmsp') || combinedEntity.includes('up board');
    }

    if (goalName.includes('mp board') || goalName.includes('mpbse')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('bseb') || combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('rbse') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('mpbse') || combinedEntity.includes('mp board') || (combinedEntity.includes('class 10') && !combinedEntity.includes('bihar') && !combinedEntity.includes('up'));
    }

    if (goalName.includes('rajasthan') || goalName.includes('rbse')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('bseb') || combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('mpbse') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('rbse') || combinedEntity.includes('rajasthan') || (combinedEntity.includes('class 10') && !combinedEntity.includes('bihar') && !combinedEntity.includes('up'));
    }

    if (goalName.includes('cbse')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('bseb') || combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('mpbse') || combinedEntity.includes('rbse') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('cbse') || (combinedEntity.includes('class 10') && !combinedEntity.includes('bihar') && !combinedEntity.includes('up'));
    }

    return combinedEntity.includes('class 10') || combinedEntity.includes('10th') || combinedEntity.includes('matric');
  }

  // Class 11th:
  if (goalName.includes('class 11') || goalName.includes('11th')) {
    if (combinedEntity.includes('class 9') || combinedEntity.includes('class 10') || combinedEntity.includes('class 12') || combinedEntity.includes('matric') || combinedEntity.includes('inter')) return false;
    return combinedEntity.includes('class 11') || combinedEntity.includes('11th') || combinedEntity.includes('pcm') || combinedEntity.includes('pcb');
  }

  // Class 12th (Inter):
  if (goalName.includes('class 12') || goalName.includes('12th') || goalName.includes('inter')) {
    if (combinedEntity.includes('class 9') || combinedEntity.includes('class 10') || combinedEntity.includes('matric') || combinedEntity.includes('class 11')) return false;
    
    // If specifically Bihar Board Class 12th:
    if (goalName.includes('bihar') || goalName.includes('bseb')) {
      if (combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('class 12') || combinedEntity.includes('12th') || combinedEntity.includes('inter') || combinedEntity.includes('bseb') || combinedEntity.includes('bihar');
    }

    // If specifically UP Board Class 12th:
    if (goalName.includes('up board') || goalName.includes('upmsp')) {
      if (combinedEntity.includes('bihar board') || combinedEntity.includes('bseb') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('class 12') || combinedEntity.includes('12th') || combinedEntity.includes('inter') || combinedEntity.includes('upmsp') || combinedEntity.includes('up board');
    }

    // If specifically CBSE Board Class 12th:
    if (goalName.includes('cbse')) {
      if (combinedEntity.includes('bihar') || combinedEntity.includes('bseb') || combinedEntity.includes('up board') || combinedEntity.includes('upmsp') || combinedEntity.includes('icse')) return false;
      return combinedEntity.includes('cbse') || combinedEntity.includes('class 12');
    }

    return combinedEntity.includes('class 12') || combinedEntity.includes('12th') || combinedEntity.includes('inter') || combinedEntity.includes('senior board');
  }

  // Banking & Insurance
  if (goalName.includes('sbi') || goalName.includes('ibps') || goalName.includes('bank') || goalName.includes('rbi')) {
    if (
      combinedEntity.includes('railway') || 
      combinedEntity.includes('rrb') || 
      combinedEntity.includes('ssc') || 
      combinedEntity.includes('b.tech') || 
      combinedEntity.includes('cbse') || 
      combinedEntity.includes('bseb') ||
      combinedEntity.includes('bihar') ||
      combinedEntity.includes('police') ||
      combinedEntity.includes('csbc') ||
      combinedEntity.includes('upprpb') ||
      combinedEntity.includes('bpsc')
    ) return false;
    
    // Strict match for SBI Clerk
    if (goalName.includes('sbi') && goalName.includes('clerk')) {
      return (hasWord(combinedEntity, 'sbi') && hasWord(combinedEntity, 'clerk')) || hasWord(combinedEntity, 'sbi') || (hasWord(combinedEntity, 'ibps') && hasWord(combinedEntity, 'clerk')) || (hasWord(combinedEntity, 'bank') && hasWord(combinedEntity, 'clerk'));
    }
    return hasWord(combinedEntity, 'sbi') || hasWord(combinedEntity, 'ibps') || hasWord(combinedEntity, 'rbi') || hasWord(combinedEntity, 'bank') || hasWord(combinedEntity, 'banking');
  }

  // Railways RRB
  if (goalName.includes('railway') || goalName.includes('rrb') || goalName.includes('ntpc') || goalName.includes('group d') || goalName.includes('alp')) {
    if (combinedEntity.includes('bank') || combinedEntity.includes('sbi') || combinedEntity.includes('ibps')) return false;
    return hasWord(combinedEntity, 'railway') || hasWord(combinedEntity, 'rrb') || hasWord(combinedEntity, 'ntpc') || combinedEntity.includes('group d') || hasWord(combinedEntity, 'alp');
  }

  // Staff Selection Commission (SSC)
  if (goalName.includes('ssc') || goalName.includes('cgl') || goalName.includes('chsl') || goalName.includes('mts')) {
    if (combinedEntity.includes('bank') || combinedEntity.includes('sbi') || combinedEntity.includes('ibps') || combinedEntity.includes('railway') || combinedEntity.includes('rrb')) return false;
    return hasWord(combinedEntity, 'ssc') || hasWord(combinedEntity, 'cgl') || hasWord(combinedEntity, 'chsl') || hasWord(combinedEntity, 'mts') || combinedEntity.includes('gd constable');
  }

  // School Boards: Bihar Board (BSEB 10th / 12th)
  if (goalName.includes('bseb') || goalName.includes('bihar board') || goalName.includes('matric') || (goalName.includes('bihar') && goalName.includes('10th'))) {
    return combinedEntity.includes('bseb') || combinedEntity.includes('bihar board') || combinedEntity.includes('matric') || (combinedEntity.includes('bihar') && combinedEntity.includes('board'));
  }

  // School Boards: CBSE (10th / 12th)
  if (goalName.includes('cbse')) {
    return combinedEntity.includes('cbse');
  }

  // School Boards: UP Board (UPMSP)
  if (goalName.includes('up board') || goalName.includes('upmsp')) {
    return combinedEntity.includes('up board') || combinedEntity.includes('upmsp');
  }

  // State PSC (BPSC, UPPSC, MPPSC)
  if (goalName.includes('bpsc') || goalName.includes('uppsc') || goalName.includes('mppsc') || goalName.includes('psc') || goalName.includes('pcs')) {
    return combinedEntity.includes('bpsc') || combinedEntity.includes('uppsc') || combinedEntity.includes('mppsc') || combinedEntity.includes('pcs') || combinedEntity.includes('civil services');
  }

  // College Degrees & Technical Streams (Strict Stream Isolation)
  // 1. B.Tech / B.E. Engineering
  if (goalName.includes('b.tech') || goalName.includes('btech') || (goalName.includes('engineering') && !goalName.includes('diploma') && !goalName.includes('polytechnic'))) {
    if (combinedEntity.includes('polytechnic') || combinedEntity.includes('diploma') || combinedEntity.includes('humanities') || combinedEntity.includes('b.a.') || combinedEntity.includes('pure sciences') || combinedEntity.includes('b.sc') || combinedEntity.includes('commerce') || combinedEntity.includes('b.com')) return false;
    return combinedEntity.includes('b.tech') || combinedEntity.includes('btech') || combinedEntity.includes('b.e.') || combinedEntity.includes('engineering');
  }

  // 2. Polytechnic & Diploma in Engineering
  if (goalName.includes('polytechnic') || goalName.includes('diploma')) {
    if (combinedEntity.includes('b.tech') || combinedEntity.includes('btech') || combinedEntity.includes('humanities') || combinedEntity.includes('b.sc')) return false;
    return combinedEntity.includes('polytechnic') || combinedEntity.includes('diploma');
  }

  // 3. BCA & MCA (Computer Applications / IT)
  if (goalName.includes('bca') || goalName.includes('mca')) {
    if (combinedEntity.includes('humanities') || combinedEntity.includes('b.a.') || combinedEntity.includes('commerce') || combinedEntity.includes('polytechnic')) return false;
    return combinedEntity.includes('bca') || combinedEntity.includes('mca');
  }

  // 4. B.Sc & M.Sc (Pure Sciences)
  if (goalName.includes('b.sc') || goalName.includes('bsc') || goalName.includes('m.sc') || goalName.includes('msc')) {
    if (combinedEntity.includes('humanities') || combinedEntity.includes('b.a.') || combinedEntity.includes('commerce') || combinedEntity.includes('b.tech')) return false;
    return combinedEntity.includes('b.sc') || combinedEntity.includes('bsc') || combinedEntity.includes('m.sc') || combinedEntity.includes('pure sciences');
  }

  // 5. B.Com & M.Com (Commerce & Finance)
  if (goalName.includes('b.com') || goalName.includes('bcom') || goalName.includes('m.com') || goalName.includes('mcom') || goalName.includes('commerce')) {
    return combinedEntity.includes('b.com') || combinedEntity.includes('bcom') || combinedEntity.includes('m.com') || combinedEntity.includes('commerce') || combinedEntity.includes('accounting');
  }

  // 6. B.A. & M.A. (Humanities & Social Sciences)
  if (goalName.includes('b.a.') || goalName.includes('m.a.') || goalName.includes('humanities') || goalName.includes('social sciences')) {
    if (combinedEntity.includes('engineering') || combinedEntity.includes('b.tech') || combinedEntity.includes('pure sciences') || combinedEntity.includes('b.sc')) return false;
    return combinedEntity.includes('b.a.') || combinedEntity.includes('m.a.') || combinedEntity.includes('humanities') || combinedEntity.includes('social sciences');
  }

  return combinedEntity.includes(goalName);
}

/**
 * Smart Exam Eligibility Resolver
 * Prevents school exams from showing "Graduate" or "Graduate / 12th".
 * Always uses database-defined eligibility, or intelligently infers from exam title.
 */
export function getExamEligibility(exam: any): string {
  const name = `${exam?.name || ''} ${exam?.title || ''} ${exam?.conductingBody || ''}`.toLowerCase();

  // Always infer school classes accurately even if legacy DB rows defaulted to "Graduate"
  if (name.includes('class 8') || name.includes('8th')) return 'Class 8th';
  if (name.includes('class 9') || name.includes('9th')) return 'Class 9th';
  if (name.includes('class 10') || name.includes('10th') || name.includes('matric')) return 'Class 10th Board';
  if (name.includes('class 11') || name.includes('11th')) return 'Class 11th';
  if (name.includes('class 12') || name.includes('12th') || /\binter\b/.test(name) || name.includes('intermediate')) return 'Class 12th Board';

  if (exam?.eligibility && typeof exam.eligibility === 'string' && exam.eligibility.trim()) {
    return exam.eligibility.trim();
  }
  if (exam?.qualification && typeof exam.qualification === 'string' && exam.qualification.trim()) {
    return exam.qualification.trim();
  }

  if (name.includes('bihar police') || name.includes('up police') || name.includes('constable')) return '12th Pass';
  if (name.includes('gd constable') || name.includes('group d') || name.includes('mts')) return '10th Pass';
  if (name.includes('ntpc')) return '12th Pass / Graduate';
  if (name.includes('b.tech') || name.includes('engineering')) return 'B.Tech / B.E.';
  if (name.includes('bca') || name.includes('mca')) return 'BCA / MCA';
  if (name.includes('cgl') || name.includes('po') || name.includes('bpsc') || name.includes('si') || name.includes('civil services')) return 'Graduate';

  return 'All Eligible';
}
