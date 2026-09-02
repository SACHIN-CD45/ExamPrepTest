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

  // 2. Specific Major Domain Rules
  // State Police
  if (goalName.includes('bihar police') || goalName.includes('csbc') || goalName.includes('bpssc')) {
    if (combinedEntity.includes('bihar police') || combinedEntity.includes('csbc') || combinedEntity.includes('bpssc')) return true;
    if (combinedEntity.includes('bihar') && (combinedEntity.includes('police') || combinedEntity.includes('si') || combinedEntity.includes('constable') || combinedEntity.includes('daroga'))) return true;
    if (combinedEntity.includes('police') && (combinedEntity.includes('constable') || combinedEntity.includes('sub inspector'))) return true;
  }

  if (goalName.includes('up police') || goalName.includes('upsi') || goalName.includes('uppbpb')) {
    if (combinedEntity.includes('up police') || combinedEntity.includes('upsi') || combinedEntity.includes('uppbpb')) return true;
    if (combinedEntity.includes('uttar pradesh') && combinedEntity.includes('police')) return true;
  }

  if (goalName.includes('rajasthan police') || goalName.includes('mp police')) {
    if (combinedEntity.includes('police') && (combinedEntity.includes('rajasthan') || combinedEntity.includes('mp') || combinedEntity.includes('constable'))) return true;
  }

  // Staff Selection (SSC)
  if (goalName.includes('ssc') || goalName.includes('cgl') || goalName.includes('chsl') || goalName.includes('mts') || goalName.includes('gd')) {
    if (combinedEntity.includes('ssc') || combinedEntity.includes('cgl') || combinedEntity.includes('chsl') || combinedEntity.includes('mts') || combinedEntity.includes('gd constable') || combinedEntity.includes('staff selection')) return true;
  }

  // Railways RRB
  if (goalName.includes('railway') || goalName.includes('rrb') || goalName.includes('ntpc') || goalName.includes('group d') || goalName.includes('alp')) {
    if (combinedEntity.includes('railway') || combinedEntity.includes('rrb') || combinedEntity.includes('ntpc') || combinedEntity.includes('group d') || combinedEntity.includes('alp') || combinedEntity.includes('loco pilot')) return true;
  }

  // Banking
  if (goalName.includes('sbi') || goalName.includes('ibps') || goalName.includes('bank') || goalName.includes('rbi')) {
    if (combinedEntity.includes('sbi') || combinedEntity.includes('ibps') || combinedEntity.includes('bank') || combinedEntity.includes('clerk') || combinedEntity.includes('po') || combinedEntity.includes('rbi')) return true;
  }

  // State PSC (BPSC, UPPSC, MPPSC)
  if (goalName.includes('bpsc') || goalName.includes('uppsc') || goalName.includes('mppsc') || goalName.includes('psc') || goalName.includes('pcs')) {
    if (combinedEntity.includes('bpsc') || combinedEntity.includes('uppsc') || combinedEntity.includes('mppsc') || combinedEntity.includes('pcs') || combinedEntity.includes('civil services')) return true;
  }

  // College Degrees
  if (goalName.includes('b.tech') || goalName.includes('btech') || goalName.includes('bca') || goalName.includes('b.sc') || goalName.includes('bsc') || goalName.includes('college')) {
    if (combinedEntity.includes('engineering') || combinedEntity.includes('computer science') || combinedEntity.includes('bca') || combinedEntity.includes('b.sc') || combinedEntity.includes('btech') || combinedEntity.includes('semester')) return true;
  }

  // School Boards
  if (goalName.includes('cbse') || goalName.includes('bseb') || goalName.includes('upmsp') || goalName.includes('board') || goalName.includes('class 10') || goalName.includes('class 12')) {
    if (combinedEntity.includes('cbse') || combinedEntity.includes('bseb') || combinedEntity.includes('bihar board') || combinedEntity.includes('up board') || combinedEntity.includes('class 10') || combinedEntity.includes('class 12') || combinedEntity.includes('matric') || combinedEntity.includes('inter')) return true;
  }

  // 3. Significant Keyword Overlap
  const goalTokens = goalName.split(' ').filter(w => w.length > 2 && !['and', 'the', 'for', 'all', 'tier', 'cbt', 'level', 'exam', 'exams'].includes(w));
  if (goalTokens.length > 0) {
    const matchCount = goalTokens.filter(t => combinedEntity.includes(t)).length;
    if (matchCount >= 1) return true;
  }

  return false;
}
