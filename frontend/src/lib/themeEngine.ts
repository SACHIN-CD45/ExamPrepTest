/**
 * Enterprise Dynamic Theme & Gradient Engine for PrepMaster Pro
 * Automatically produces world-class color palettes, mesh gradients, and glow effects
 * for any exam, subject, or test created dynamically from MongoDB Atlas!
 */

export interface EntityTheme {
  name: string;
  gradientBg: string;
  cardBg: string;
  lightBg: string;
  borderColor: string;
  textColor: string;
  glowShadow: string;
  badgeGradient: string;
  accentColor: string;
  accentIconColor: string;
}

const PRESET_PALETTES: EntityTheme[] = [
  {
    name: 'ocean-indigo',
    gradientBg: 'from-blue-600 via-indigo-600 to-violet-700',
    cardBg: 'from-blue-900/40 via-indigo-950/40 to-slate-900',
    lightBg: 'bg-blue-500/10 dark:bg-blue-500/15',
    borderColor: 'border-blue-500/30 dark:border-blue-500/25',
    textColor: 'text-blue-600 dark:text-blue-400',
    glowShadow: 'shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25',
    badgeGradient: 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white',
    accentColor: '#3b82f6',
    accentIconColor: 'text-blue-500'
  },
  {
    name: 'cyber-purple',
    gradientBg: 'from-purple-600 via-violet-600 to-indigo-700',
    cardBg: 'from-purple-900/40 via-violet-950/40 to-slate-900',
    lightBg: 'bg-purple-500/10 dark:bg-purple-500/15',
    borderColor: 'border-purple-500/30 dark:border-purple-500/25',
    textColor: 'text-purple-600 dark:text-purple-400',
    glowShadow: 'shadow-lg shadow-purple-500/15 hover:shadow-purple-500/25',
    badgeGradient: 'bg-gradient-to-r from-purple-500 to-violet-600 text-white',
    accentColor: '#a855f7',
    accentIconColor: 'text-purple-500'
  },
  {
    name: 'emerald-aurora',
    gradientBg: 'from-emerald-600 via-teal-600 to-cyan-700',
    cardBg: 'from-emerald-900/40 via-teal-950/40 to-slate-900',
    lightBg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    borderColor: 'border-emerald-500/30 dark:border-emerald-500/25',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    glowShadow: 'shadow-lg shadow-emerald-500/15 hover:shadow-emerald-500/25',
    badgeGradient: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white',
    accentColor: '#10b981',
    accentIconColor: 'text-emerald-500'
  },
  {
    name: 'amber-flame',
    gradientBg: 'from-amber-500 via-orange-600 to-rose-600',
    cardBg: 'from-amber-900/40 via-orange-950/40 to-slate-900',
    lightBg: 'bg-amber-500/10 dark:bg-amber-500/15',
    borderColor: 'border-amber-500/30 dark:border-amber-500/25',
    textColor: 'text-amber-600 dark:text-amber-400',
    glowShadow: 'shadow-lg shadow-amber-500/15 hover:shadow-amber-500/25',
    badgeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white',
    accentColor: '#f59e0b',
    accentIconColor: 'text-amber-500'
  },
  {
    name: 'crimson-pulse',
    gradientBg: 'from-rose-600 via-pink-600 to-purple-700',
    cardBg: 'from-rose-900/40 via-pink-950/40 to-slate-900',
    lightBg: 'bg-rose-500/10 dark:bg-rose-500/15',
    borderColor: 'border-rose-500/30 dark:border-rose-500/25',
    textColor: 'text-rose-600 dark:text-rose-400',
    glowShadow: 'shadow-lg shadow-rose-500/15 hover:shadow-rose-500/25',
    badgeGradient: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white',
    accentColor: '#f43f5e',
    accentIconColor: 'text-rose-500'
  },
  {
    name: 'electric-cyan',
    gradientBg: 'from-cyan-500 via-sky-600 to-blue-700',
    cardBg: 'from-cyan-900/40 via-sky-950/40 to-slate-900',
    lightBg: 'bg-cyan-500/10 dark:bg-cyan-500/15',
    borderColor: 'border-cyan-500/30 dark:border-cyan-500/25',
    textColor: 'text-cyan-600 dark:text-cyan-400',
    glowShadow: 'shadow-lg shadow-cyan-500/15 hover:shadow-cyan-500/25',
    badgeGradient: 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white',
    accentColor: '#06b6d4',
    accentIconColor: 'text-cyan-500'
  },
];

// Well-known domain keyword mappings
const KEYWORD_MAP: Record<string, number> = {
  // Quant / Math
  quant: 0,
  math: 0,
  aptitude: 0,
  ssc: 0,
  cgl: 0,
  
  // Reasoning / Logic
  reasoning: 1,
  intelligence: 1,
  logic: 1,
  upsc: 1,
  bpsc: 1,
  
  // GA / GK / Current Affairs
  general: 2,
  awareness: 2,
  affairs: 2,
  railway: 2,
  rrb: 2,
  
  // English / Verbal
  english: 3,
  comprehension: 3,
  verbal: 3,
  banking: 3,
  ibps: 3,
  sbi: 3,

  // Live / Speed / Drill
  live: 4,
  speed: 4,
  mega: 4,
  arena: 4,
};

/**
 * Deterministically computes a premium enterprise theme for any string
 * so newly added exams/subjects from Admin automatically look stunning!
 */
export function getEntityTheme(identifier: string = '', fallbackType: string = ''): EntityTheme {
  const cleanId = (identifier || fallbackType || 'default').toLowerCase().trim();

  // 1. Check direct keyword match
  for (const [kw, index] of Object.entries(KEYWORD_MAP)) {
    if (cleanId.includes(kw)) {
      return PRESET_PALETTES[index];
    }
  }

  // 2. Deterministic string hash fallback
  let hash = 0;
  for (let i = 0; i < cleanId.length; i++) {
    hash = (hash << 5) - hash + cleanId.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  const index = Math.abs(hash) % PRESET_PALETTES.length;
  return PRESET_PALETTES[index];
}
