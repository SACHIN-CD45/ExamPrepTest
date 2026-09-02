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

  const combinedEntity = `${entityTitle} ${entityExam} ${entityCategory} ${entitySubject} ${entityTopic} ${entityDesc}`;

  // 1. Direct Substring Match
  if (combinedEntity.includes(goalName)) return true;

  // 2. Specific Strict Major Domain Rules (Prevents cross-exam pollution)
  // State Police: Bihar Police (CSBC / BPSSC)
  if (goalName.includes('bihar police') || goalName.includes('csbc') || goalName.includes('bpssc')) {
    if (combinedEntity.includes('bihar') && (combinedEntity.includes('police') || combinedEntity.includes('si') || combinedEntity.includes('constable') || combinedEntity.includes('csbc') || combinedEntity.includes('bpssc') || combinedEntity.includes('daroga'))) return true;
    if (combinedEntity.includes('bihar police') || combinedEntity.includes('csbc') || combinedEntity.includes('bpssc')) return true;
    return false;
  }

  // State Police: UP Police (UPPRPB / UPSI)
  if (goalName.includes('up police') || goalName.includes('upsi') || goalName.includes('uppbpb') || goalName.includes('upprpb')) {
    if ((combinedEntity.includes('up') || combinedEntity.includes('uttar pradesh')) && (combinedEntity.includes('police') || combinedEntity.includes('si') || combinedEntity.includes('constable') || combinedEntity.includes('upsi') || combinedEntity.includes('upprpb'))) return true;
    if (combinedEntity.includes('up police') || combinedEntity.includes('upsi')) return true;
    return false;
  }

  // State Police: MP Police (ESB)
  if (goalName.includes('mp police')) {
    if (combinedEntity.includes('mp') && (combinedEntity.includes('police') || combinedEntity.includes('constable') || combinedEntity.includes('esb'))) return true;
    return false;
  }

  // State Police: Rajasthan Police
  if (goalName.includes('rajasthan police')) {
    if (combinedEntity.includes('rajasthan') && (combinedEntity.includes('police') || combinedEntity.includes('constable'))) return true;
    return false;
  }

  // School Boards: Bihar Board (BSEB 10th / 12th)
  if (goalName.includes('bseb') || goalName.includes('bihar board') || goalName.includes('matric') || (goalName.includes('bihar') && goalName.includes('10th'))) {
    if (combinedEntity.includes('bseb') || combinedEntity.includes('bihar board') || combinedEntity.includes('matric') || (combinedEntity.includes('bihar') && combinedEntity.includes('board'))) return true;
    return false;
  }

  // School Boards: CBSE (10th / 12th)
  if (goalName.includes('cbse')) {
    if (combinedEntity.includes('cbse')) return true;
    return false;
  }

  // School Boards: UP Board (UPMSP)
  if (goalName.includes('up board') || goalName.includes('upmsp')) {
    if (combinedEntity.includes('up board') || combinedEntity.includes('upmsp')) return true;
    return false;
  }

  // Staff Selection Commission (SSC)
  if (goalName.includes('ssc') || goalName.includes('cgl') || goalName.includes('chsl') || goalName.includes('mts') || goalName.includes('ssc gd')) {
    if (combinedEntity.includes('ssc') || combinedEntity.includes('cgl') || combinedEntity.includes('chsl') || combinedEntity.includes('mts') || combinedEntity.includes('gd constable') || combinedEntity.includes('staff selection')) return true;
    return false;
  }

  // Railways RRB
  if (goalName.includes('railway') || goalName.includes('rrb') || goalName.includes('ntpc') || goalName.includes('group d') || goalName.includes('alp')) {
    if (combinedEntity.includes('railway') || combinedEntity.includes('rrb') || combinedEntity.includes('ntpc') || combinedEntity.includes('group d') || combinedEntity.includes('alp') || combinedEntity.includes('loco pilot')) return true;
    return false;
  }

  // Banking & Insurance
  if (goalName.includes('sbi') || goalName.includes('ibps') || goalName.includes('bank') || goalName.includes('rbi')) {
    if (combinedEntity.includes('sbi') || combinedEntity.includes('ibps') || combinedEntity.includes('bank') || combinedEntity.includes('clerk') || combinedEntity.includes('po') || combinedEntity.includes('rbi')) return true;
    return false;
  }

  // State PSC (BPSC, UPPSC, MPPSC)
  if (goalName.includes('bpsc') || goalName.includes('uppsc') || goalName.includes('mppsc') || goalName.includes('psc') || goalName.includes('pcs')) {
    if (combinedEntity.includes('bpsc') || combinedEntity.includes('uppsc') || combinedEntity.includes('mppsc') || combinedEntity.includes('pcs') || combinedEntity.includes('civil services')) return true;
    return false;
  }

  // College Degrees & Technical
  if (goalName.includes('b.tech') || goalName.includes('btech') || goalName.includes('bca') || goalName.includes('mca') || goalName.includes('b.sc') || goalName.includes('bsc') || goalName.includes('college') || goalName.includes('engineering')) {
    if (combinedEntity.includes('engineering') || combinedEntity.includes('computer science') || combinedEntity.includes('bca') || combinedEntity.includes('b.sc') || combinedEntity.includes('btech') || combinedEntity.includes('semester') || combinedEntity.includes('diploma') || combinedEntity.includes('polytechnic')) return true;
    return false;
  }

  // 3. Fallback Significant Keyword Overlap
  const goalTokens = goalName.split(' ').filter(w => w.length > 2 && !['and', 'the', 'for', 'all', 'tier', 'cbt', 'level', 'exam', 'exams'].includes(w));
  if (goalTokens.length > 0) {
    const matchCount = goalTokens.filter(t => combinedEntity.includes(t)).length;
    if (matchCount >= 2) return true;
  }

  return false;
}
