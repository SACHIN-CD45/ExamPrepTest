/**
 * Platform Production Constants
 * Examlyn - India's Premier Online Assessment Platform
 */

export const APP_CONFIG = {
  APP_NAME: 'Examlyn',
  TAGLINE: 'Online Mock Assessment & CBT Portal',
  VERSION: '2.4.0-production',
  SUPPORT_EMAIL: 'support@examlyn.in',
  CONTACT_PHONE: '+91 1800-PREP-PRO',
  MAX_FULLSCREEN_WARNINGS: 3,
  DEFAULT_LANG: 'English',
  SUPPORTED_LANGUAGES: ['English', 'Hindi'] as const,
  SECTIONS_DEFAULT_DURATION_MINS: 60,
  DEFAULT_MARKING_SCHEME: {
    CORRECT: 2,
    INCORRECT: -0.50,
    UNATTEMPTED: 0,
  },
} as const;

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
  'Uttarakhand', 'West Bengal'
] as const;

export const QUALIFICATIONS = [
  'Class 9th (School Student)',
  'Class 10th (Matric Appearing)',
  'Class 11th (Senior Secondary)',
  'Class 12th (Inter Appearing)',
  '10th Pass (Matriculation)',
  '12th Pass (Higher Secondary)',
  'Diploma / ITI',
  'Graduate (Any Stream)',
  'Post Graduate',
  'B.Tech / B.E.',
  'B.Ed / D.El.Ed'
] as const;

export const SOCIAL_CATEGORIES = [
  { value: 'UR', label: 'General / Unreserved (UR)' },
  { value: 'OBC_NCL', label: 'OBC - Non-Creamy Layer (NCL)' },
  { value: 'OBC_CL', label: 'OBC - Creamy Layer (CL)' },
  { value: 'EWS', label: 'Economically Weaker Section (EWS)' },
  { value: 'SC', label: 'Scheduled Caste (SC)' },
  { value: 'ST', label: 'Scheduled Tribe (ST)' },
] as const;

