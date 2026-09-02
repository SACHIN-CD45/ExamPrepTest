export interface AvatarItem {
  id: string;
  name: string;
  gender: 'male' | 'female';
  icon: string;
  bgGradient: string;
  textColor: string;
  borderColor: string;
}

export const AVATAR_COLLECTION: AvatarItem[] = [
  // ── MALE AVATARS ──
  {
    id: 'male-scholar',
    name: 'Male Scholar',
    gender: 'male',
    icon: '👨‍🎓',
    bgGradient: 'from-blue-600 to-indigo-800',
    textColor: 'text-blue-100',
    borderColor: 'border-blue-400'
  },
  {
    id: 'male-officer',
    name: 'Male Officer',
    gender: 'male',
    icon: '👨‍💼',
    bgGradient: 'from-slate-700 to-slate-900',
    textColor: 'text-slate-100',
    borderColor: 'border-slate-400'
  },
  {
    id: 'male-aspirant',
    name: 'Male Aspirant',
    gender: 'male',
    icon: '👦',
    bgGradient: 'from-cyan-600 to-blue-700',
    textColor: 'text-cyan-100',
    borderColor: 'border-cyan-400'
  },
  {
    id: 'male-topper',
    name: 'Male Topper',
    gender: 'male',
    icon: '🧑‍💻',
    bgGradient: 'from-indigo-600 to-violet-800',
    textColor: 'text-indigo-100',
    borderColor: 'border-indigo-400'
  },

  // ── FEMALE AVATARS ──
  {
    id: 'female-scholar',
    name: 'Female Scholar',
    gender: 'female',
    icon: '👩‍🎓',
    bgGradient: 'from-pink-600 to-rose-800',
    textColor: 'text-pink-100',
    borderColor: 'border-pink-400'
  },
  {
    id: 'female-officer',
    name: 'Female Officer',
    gender: 'female',
    icon: '👩‍💼',
    bgGradient: 'from-purple-700 to-indigo-900',
    textColor: 'text-purple-100',
    borderColor: 'border-purple-400'
  },
  {
    id: 'female-aspirant',
    name: 'Female Aspirant',
    gender: 'female',
    icon: '👧',
    bgGradient: 'from-rose-500 to-pink-600',
    textColor: 'text-rose-100',
    borderColor: 'border-rose-400'
  },
  {
    id: 'female-topper',
    name: 'Female Topper',
    gender: 'female',
    icon: '👩‍💻',
    bgGradient: 'from-fuchsia-600 to-pink-700',
    textColor: 'text-fuchsia-100',
    borderColor: 'border-fuchsia-400'
  }
];

export function getAvatarById(avatarId?: string): AvatarItem {
  const found = AVATAR_COLLECTION.find(a => a.id === avatarId);
  return found || AVATAR_COLLECTION[0];
}

export function getDefaultAvatar(gender: 'male' | 'female' = 'male'): AvatarItem {
  return gender === 'female' ? AVATAR_COLLECTION[4] : AVATAR_COLLECTION[0];
}
