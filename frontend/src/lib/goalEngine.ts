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
  }
): boolean {
  if (!targetGoal || !targetGoal.examId || targetGoal.examId === 'all') {
    return true;
  }

  const goalName = clean(targetGoal.examName);
  
  const entityTitle = clean(entity.title || entity.name || '');
  const entityExam = clean(entity.examName || '');
  const entityCategory = clean(entity.category || '');
  const entitySubject = clean(entity.subject || entity.subjectName || '');
  const entityTopic = clean(entity.topic || '');
  const entityDesc = clean(entity.description || '');

  const combinedEntity = `${entityTitle} ${entityExam} ${entityCategory} ${entitySubject} ${entityTopic} ${entityDesc}`.trim();

  // 1. Hard Domain Barrier: Police vs Non-Police
  const isEntityPolice = combinedEntity.includes('police') || combinedEntity.includes('csbc') || combinedEntity.includes('upprpb') || combinedEntity.includes('bpssc') || combinedEntity.includes('daroga');
  const isGoalPolice = goalName.includes('police') || goalName.includes('csbc') || goalName.includes('upprpb') || goalName.includes('bpssc');

  if (isEntityPolice && !isGoalPolice) return false;
  if (!isEntityPolice && isGoalPolice) return false;

  // 2. Specific Strict Major Domain Rules
  // State Police: Bihar Police (CSBC / BPSSC)
  if (goalName.includes('bihar police') || goalName.includes('csbc') || goalName.includes('bpssc')) {
    if (combinedEntity.includes('up police') || combinedEntity.includes('mp police') || combinedEntity.includes('rajasthan police')) return false;
    return combinedEntity.includes('bihar') || combinedEntity.includes('csbc') || combinedEntity.includes('bpssc');
  }

  // State Police: UP Police (UPPRPB / UPSI)
  if (goalName.includes('up police') || goalName.includes('upsi') || goalName.includes('upprpb')) {
    if (combinedEntity.includes('bihar police') || combinedEntity.includes('mp police') || combinedEntity.includes('rajasthan police')) return false;
    return combinedEntity.includes('up') || combinedEntity.includes('uttar pradesh') || combinedEntity.includes('upprpb') || combinedEntity.includes('upsi');
  }

  // State Police: MP Police (ESB)
  if (goalName.includes('mp police')) {
    return combinedEntity.includes('mp') && (combinedEntity.includes('police') || combinedEntity.includes('constable') || combinedEntity.includes('esb'));
  }

  // State Police: Rajasthan Police
  if (goalName.includes('rajasthan police')) {
    return combinedEntity.includes('rajasthan') && (combinedEntity.includes('police') || combinedEntity.includes('constable'));
  }

  // Banking & Insurance
  if (goalName.includes('sbi') || goalName.includes('ibps') || goalName.includes('bank') || goalName.includes('rbi')) {
    if (combinedEntity.includes('railway') || combinedEntity.includes('rrb') || combinedEntity.includes('ssc') || combinedEntity.includes('b.tech') || combinedEntity.includes('cbse') || combinedEntity.includes('bseb')) return false;
    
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

  // College Degrees & Technical
  if (goalName.includes('b.tech') || goalName.includes('btech') || goalName.includes('bca') || goalName.includes('mca') || goalName.includes('b.sc') || goalName.includes('bsc') || goalName.includes('college') || goalName.includes('engineering')) {
    return combinedEntity.includes('engineering') || combinedEntity.includes('computer science') || combinedEntity.includes('bca') || combinedEntity.includes('b.sc') || combinedEntity.includes('btech') || combinedEntity.includes('semester') || combinedEntity.includes('diploma') || combinedEntity.includes('polytechnic');
  }

  return combinedEntity.includes(goalName);

  return false;
}
