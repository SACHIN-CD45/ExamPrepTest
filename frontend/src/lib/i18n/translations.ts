// ─────────────────────────────────────────────────────────────────────────────
// EXAMLYN MULTI-LANGUAGE LOCALIZATION ENGINE (INDIAN LANGUAGES)
// Supports: English (en), Hindi (hi), Marathi (mr), Gujarati (gu), Telugu (te), Bengali (bn)
// ─────────────────────────────────────────────────────────────────────────────

export type SupportedLanguage = 'en' | 'hi' | 'mr' | 'gu' | 'te' | 'bn';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  shortLabel: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', shortLabel: 'EN', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हि', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', shortLabel: 'मर', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', shortLabel: 'ગુ', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', shortLabel: 'বা', flag: '🇮🇳' },
];

export const UI_TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    // Top Bar & Header
    'good_morning': 'Good Morning',
    'good_afternoon': 'Good Afternoon',
    'good_evening': 'Good Evening',
    'guest_mode': 'Guest Mode',
    'enrolled': 'Enrolled',
    'sign_in_register': 'Sign In / Register',
    'log_in': 'Log In',
    'target_goal': 'Target Goal',
    'goal': 'Goal',
    'change': 'Change',
    'switch': 'Switch',
    'search_placeholder': 'Search tests, exams, notes...',
    'search': 'Search',
    'switch_language': 'Select Platform Language',
    'select_lang_sub': 'Choose your preferred language for Examlyn interface',

    // Navigation Drawer & Tabs
    'nav_home': 'Home',
    'nav_tests': 'Mock Tests',
    'nav_live_tests': 'Live Arena',
    'nav_notes': 'Smart Notes',
    'nav_omr': 'OMR Portal',
    'nav_pricing': 'Pass Pro',
    'nav_profile': 'Profile',
    'nav_bookmarks': 'Bookmarks',
    'nav_mistakes': 'Mistake Notebook',
    'nav_leaderboard': 'Rank Leaderboard',

    // Common Actions
    'start_test': 'Start Test',
    'start_mock': 'Start Mock',
    'start_quiz': 'Start Daily Habit',
    'attempt_now': 'Attempt Now',
    'view_solutions': 'View Detailed Solutions',
    'download_omr': 'Download OMR Sheet',
    'download_booklet': 'Download Question Booklet',
    'submit_test': 'Submit Test',
    'next': 'Next',
    'previous': 'Previous',
    'close': 'Close',
    'cancel': 'Cancel',
    'save': 'Save',
    'explore': 'Explore',

    // Test & Evaluation
    'free_mock': 'Free Mock',
    'pro_pass': 'Pro Pass',
    'all_india_rank': 'All-India Rank',
    'percentile': 'Percentile',
    'accuracy': 'Accuracy',
    'score': 'Score',
    'cutoff': 'Cutoff',
    'answered': 'Answered',
    'not_answered': 'Not Answered',
    'marked_review': 'Marked for Review',
    'not_visited': 'Not Visited',
    'duration': 'Duration',
    'questions': 'Questions',
    'marks': 'Marks',

    // Teacher & Coaching
    'teacher_portal': 'Coaching Institute Portal',
    'educator_pass': 'Educator & Institute Pass',
    'watermark_label': 'Custom Coaching Watermark',
    'batch_name': 'Batch / Classroom Name',
  },

  hi: {
    // Top Bar & Header
    'good_morning': 'शुभ प्रभात',
    'good_afternoon': 'शुभ दोपहर',
    'good_evening': 'शुभ संध्या',
    'guest_mode': 'अतिथि मोड',
    'enrolled': 'नामांकित',
    'sign_in_register': 'लॉग इन / पंजीकरण',
    'log_in': 'लॉग इन',
    'target_goal': 'लक्ष्य परीक्षा',
    'goal': 'लक्ष्य',
    'change': 'बदलें',
    'switch': 'बदलें',
    'search_placeholder': 'टेस्ट, परीक्षा, नोट्स खोजें...',
    'search': 'खोजें',
    'switch_language': 'भाषा चुनें',
    'select_lang_sub': 'एग्जामलिन पोर्टल के लिए अपनी पसंदीदा भाषा चुनें',

    // Navigation Drawer & Tabs
    'nav_home': 'मुख्य पृष्ठ',
    'nav_tests': 'मॉक टेस्ट',
    'nav_live_tests': 'लाइव अरीना',
    'nav_notes': 'स्मार्ट नोट्स',
    'nav_omr': 'ओएमआर पोर्टल',
    'nav_pricing': 'पास प्रो',
    'nav_profile': 'प्रोफ़ाइल',
    'nav_bookmarks': 'बुकमार्क',
    'nav_mistakes': 'गलती नोटबुक',
    'nav_leaderboard': 'रैंक लीडरबोर्ड',

    // Common Actions
    'start_test': 'टेस्ट शुरू करें',
    'start_mock': 'मॉक शुरू करें',
    'start_quiz': 'दैनिक अभ्यास शुरू करें',
    'attempt_now': 'अभी प्रयास करें',
    'view_solutions': 'विस्तृत समाधान देखें',
    'download_omr': 'ओएमआर शीट डाउनलोड करें',
    'download_booklet': 'प्रश्न पुस्तिका डाउनलोड करें',
    'submit_test': 'टेस्ट सबमिट करें',
    'next': 'अगला',
    'previous': 'पिछला',
    'close': 'बंद करें',
    'cancel': 'रद्द करें',
    'save': 'सहेजें',
    'explore': 'एक्सप्लोर करें',

    // Test & Evaluation
    'free_mock': 'मुफ़्त मॉक',
    'pro_pass': 'प्रो पास',
    'all_india_rank': 'अखिल भारतीय रैंक',
    'percentile': 'पर्सेंटाइल',
    'accuracy': 'सटीकता',
    'score': 'प्राप्तांक',
    'cutoff': 'कटऑफ',
    'answered': 'उत्तर दिया',
    'not_answered': 'उत्तर नहीं दिया',
    'marked_review': 'समीक्षा के लिए चिह्नित',
    'not_visited': 'नहीं देखा',
    'duration': 'समय अवधि',
    'questions': 'प्रश्न',
    'marks': 'पूर्णांक',

    // Teacher & Coaching
    'teacher_portal': 'कोचिंग संस्थान पोर्टल',
    'educator_pass': 'शिक्षक एवं कोचिंग पास',
    'watermark_label': 'कोचिंग वॉटरमार्क',
    'batch_name': 'बैच / क्लास का नाम',
  },

  mr: {
    // Top Bar & Header
    'good_morning': 'शुभ सकाळ',
    'good_afternoon': 'शुभ दुपार',
    'good_evening': 'शुभ संध्याकाळ',
    'guest_mode': 'अतिथी मोड',
    'enrolled': 'नोंदणीकृत',
    'sign_in_register': 'लॉगिन / नोंदणी',
    'log_in': 'लॉगिन',
    'target_goal': 'लक्ष्य परीक्षा',
    'goal': 'ध्येय',
    'change': 'बदला',
    'switch': 'बदला',
    'search_placeholder': 'चाचण्या, परीक्षा, नोट्स शोधा...',
    'search': 'शोधा',
    'switch_language': 'भाषा निवडा',
    'select_lang_sub': 'Examlyn साठी तुमची प्राधान्य भाषा निवडा',

    // Navigation Drawer & Tabs
    'nav_home': 'मुख्यपृष्ठ',
    'nav_tests': 'मॉक टेस्ट्स',
    'nav_live_tests': 'लाईव्ह अरीना',
    'nav_notes': 'स्मार्ट नोट्स',
    'nav_omr': 'ओएमआर पोर्टल',
    'nav_pricing': 'पास प्रो',
    'nav_profile': 'प्रोफाइल',
    'nav_bookmarks': 'बुकमार्क',
    'nav_mistakes': 'चूक नोंदवही',
    'nav_leaderboard': 'गुणवत्ता यादी',

    // Common Actions
    'start_test': 'चाचणी सुरू करा',
    'start_mock': 'मॉक सुरू करा',
    'start_quiz': 'दैनिक सराव सुरू करा',
    'attempt_now': 'आता सोडवा',
    'view_solutions': 'सविस्तर उत्तरे पहा',
    'download_omr': 'ओएमआर शीट डाउनलोड करा',
    'download_booklet': 'प्रश्नपत्रिका डाउनलोड करा',
    'submit_test': 'चाचणी सबमिट करा',
    'next': 'पुढील',
    'previous': 'मागील',
    'close': 'बंद करा',
    'cancel': 'रद्द करा',
    'save': 'जतन करा',
    'explore': 'शोधा',

    // Test & Evaluation
    'free_mock': 'मोफत मॉक',
    'pro_pass': 'प्रो पास',
    'all_india_rank': 'अखिल भारतीय रँक',
    'percentile': 'पर्सेंटाईल',
    'accuracy': 'अचूकता',
    'score': 'गुण',
    'cutoff': 'कटऑफ',
    'answered': 'उत्तर दिले',
    'not_answered': 'उत्तर दिले नाही',
    'marked_review': 'पुनरावलोकनासाठी चिन्हांकित',
    'not_visited': 'पाहिले नाही',
    'duration': 'वेळ',
    'questions': 'प्रश्न',
    'marks': 'एकूण गुण',

    // Teacher & Coaching
    'teacher_portal': 'कोचिंग संस्था पोर्टल',
    'educator_pass': 'शिक्षक व संस्था पास',
    'watermark_label': 'संस्था वॉटरमार्क',
    'batch_name': 'बॅच नाव',
  },

  gu: {
    // Top Bar & Header
    'good_morning': 'સુપ્રભાત',
    'good_afternoon': 'શુભ બપોર',
    'good_evening': 'શુભ સાંજ',
    'guest_mode': 'ગેસ્ટ મોડ',
    'enrolled': 'નોંધાયેલ',
    'sign_in_register': 'લૉગિન / રજીસ્ટર',
    'log_in': 'લૉગિન',
    'target_goal': 'લક્ષ્ય પરીક્ષા',
    'goal': 'લક્ષ્ય',
    'change': 'બદલો',
    'switch': 'બદલો',
    'search_placeholder': 'ટેસ્ટ, પરીક્ષા, નોટ્સ શોધો...',
    'search': 'શોધો',
    'switch_language': 'ભાષા પસંદ કરો',
    'select_lang_sub': 'Examlyn માટે તમારી પસંદગીની ભાષા પસંદ કરો',

    // Navigation Drawer & Tabs
    'nav_home': 'હોમ',
    'nav_tests': 'મૉક ટેસ્ટ',
    'nav_live_tests': 'લાઇવ એરેના',
    'nav_notes': 'સ્માર્ટ નોટ્સ',
    'nav_omr': 'OMR પોર્ટલ',
    'nav_pricing': 'પાસ પ્રો',
    'nav_profile': 'પ્રોફાઇલ',
    'nav_bookmarks': 'બુકમાર્ક્સ',
    'nav_mistakes': 'ભૂલ પુસ્તિકા',
    'nav_leaderboard': 'રેન્ક લીડરબોર્ડ',

    // Common Actions
    'start_test': 'ટેસ્ટ શરૂ કરો',
    'start_mock': 'મૉક શરૂ કરો',
    'start_quiz': 'દૈનિક અભ્યાસ શરૂ કરો',
    'attempt_now': 'હવે પ્રયાસ કરો',
    'view_solutions': 'વિગતવાર ઉકેલો જુઓ',
    'download_omr': 'OMR શીટ ડાઉનલોડ કરો',
    'download_booklet': 'પ્રશ્નપત્ર ડાઉનલોડ કરો',
    'submit_test': 'ટેસ્ટ સબમિટ કરો',
    'next': 'આગળ',
    'previous': 'પાછળ',
    'close': 'બંધ કરો',
    'cancel': 'રદ કરો',
    'save': 'સાચવો',
    'explore': 'અન્વેષણ કરો',

    // Test & Evaluation
    'free_mock': 'મફત મૉક',
    'pro_pass': 'પ્રો પાસ',
    'all_india_rank': 'ઓલ ઇન્ડિયા રેન્ક',
    'percentile': 'પર્સન્ટાઇલ',
    'accuracy': 'ચોકસાઈ',
    'score': 'ગુણ',
    'cutoff': 'કટઓફ',
    'answered': 'જવાબ આપ્યો',
    'not_answered': 'જવાબ નથી આપ્યો',
    'marked_review': 'સમીક્ષા માટે ચિહ્નિત',
    'not_visited': 'જોયેલ નથી',
    'duration': 'સમયગાળો',
    'questions': 'પ્રશ્નો',
    'marks': 'કુલ ગુણ',

    // Teacher & Coaching
    'teacher_portal': 'કોચિંગ સંસ્થા પોર્ટલ',
    'educator_pass': 'શિક્ષક અને સંસ્થા પાસ',
    'watermark_label': 'સંસ્થા વોટરમાર્ક',
    'batch_name': 'બેચ નામ',
  },

  te: {
    // Top Bar & Header
    'good_morning': 'శుభోదయం',
    'good_afternoon': 'శుభ మధ్యాహ్నం',
    'good_evening': 'శుభ సాయంత్రం',
    'guest_mode': 'గెస్ట్ మోడ్',
    'enrolled': 'నమోదైన విద్యార్థి',
    'sign_in_register': 'సైన్ ఇన్ / రిజిస్టర్',
    'log_in': 'లాగిన్',
    'target_goal': 'లక్ష్య పరీక్ష',
    'goal': 'లక్ష్యం',
    'change': 'మార్చండి',
    'switch': 'మార్చండి',
    'search_placeholder': 'పరీక్షలు, మాక్ టెస్ట్‌లు, నోట్స్ శోధించండి...',
    'search': 'శోధించండి',
    'switch_language': 'భాషను ఎంచుకోండి',
    'select_lang_sub': 'Examlyn కోసం మీకు నచ్చిన భాషను ఎంచుకోండి',

    // Navigation Drawer & Tabs
    'nav_home': 'హోమ్',
    'nav_tests': 'మాక్ టెస్ట్‌లు',
    'nav_live_tests': 'లైవ్ అరీనా',
    'nav_notes': 'స్మార్ట్ నోట్స్',
    'nav_omr': 'OMR పోర్టల్',
    'nav_pricing': 'పాస్ ప్రో',
    'nav_profile': 'ప్రొఫైల్',
    'nav_bookmarks': 'బుక్‌మార్క్‌లు',
    'nav_mistakes': 'తప్పుల నోట్‌బుక్',
    'nav_leaderboard': 'ర్యాంక్ లీడర్‌బోర్డ్',

    // Common Actions
    'start_test': 'టెస్ట్ ప్రారంభించండి',
    'start_mock': 'మాక్ ప్రారంభించండి',
    'start_quiz': 'డైలీ క్విజ్ ప్రారంభించండి',
    'attempt_now': 'ఇప్పుడే ప్రయత్నించండి',
    'view_solutions': 'పూర్తి పరిష్కారాలు చూడండి',
    'download_omr': 'OMR షీట్ డౌన్‌లోడ్ చేయండి',
    'download_booklet': 'ప్రశ్నాపత్రం డౌన్‌లోడ్ చేయండి',
    'submit_test': 'టెస్ట్ సమర్పించండి',
    'next': 'తదుపరి',
    'previous': 'మునుపటి',
    'close': 'మూసివేయి',
    'cancel': 'రద్దు చేయి',
    'save': 'సేవ్ చేయి',
    'explore': 'అన్వేషించండి',

    // Test & Evaluation
    'free_mock': 'ఉచిత మాక్',
    'pro_pass': 'ప్రో పాస్',
    'all_india_rank': 'ఆల్ ఇండియా ర్యాంక్',
    'percentile': 'శాతం (Percentile)',
    'accuracy': 'ఖచ్చితత్వం',
    'score': 'స్కోరు',
    'cutoff': 'కటాఫ్',
    'answered': 'సమాధానం ఇచ్చారు',
    'not_answered': 'సమాధానం ఇవ్వలేదు',
    'marked_review': 'సమీక్ష కోసం గుర్తించబడింది',
    'not_visited': 'సందర్శించలేదు',
    'duration': 'సమయం',
    'questions': 'ప్రశ్నలు',
    'marks': 'మార్కులు',

    // Teacher & Coaching
    'teacher_portal': 'కోచింగ్ ఇన్స్టిట్యూట్ పోర్టల్',
    'educator_pass': 'టీచర్ & ఇన్స్టిట్యూట్ పాస్',
    'watermark_label': 'కోచింగ్ వాటర్‌మార్క్',
    'batch_name': 'బ్యాచ్ పేరు',
  },

  bn: {
    // Top Bar & Header
    'good_morning': 'সুপ্রভাত',
    'good_afternoon': 'শুভ দুপুর',
    'good_evening': 'শুভ সন্ধ্যা',
    'guest_mode': 'গেস্ট মোড',
    'enrolled': 'নিবন্ধিত',
    'sign_in_register': 'সাইন ইন / রেজিস্টার',
    'log_in': 'লগ ইন',
    'target_goal': 'লক্ষ্য পরীক্ষা',
    'goal': 'লক্ষ্য',
    'change': 'পরিবর্তন',
    'switch': 'পরিবর্তন',
    'search_placeholder': 'টেস্ট, পরীক্ষা, নোট খুঁজুন...',
    'search': 'খুঁজুন',
    'switch_language': 'ভাষা নির্বাচন করুন',
    'select_lang_sub': 'Examlyn এর জন্য আপনার পছন্দের ভাষা নির্বাচন করুন',

    // Navigation Drawer & Tabs
    'nav_home': 'হোম',
    'nav_tests': 'মক টেস্ট',
    'nav_live_tests': 'লাইভ এরিনা',
    'nav_notes': 'স্মার্ট নোটস',
    'nav_omr': 'OMR পোর্টাল',
    'nav_pricing': 'পাস প্রো',
    'nav_profile': 'প্রোফাইল',
    'nav_bookmarks': 'বুকমার্ক',
    'nav_mistakes': 'ভুল খাতা',
    'nav_leaderboard': 'র‍্যাঙ্ক লিডারবোর্ড',

    // Common Actions
    'start_test': 'টেস্ট শুরু করুন',
    'start_mock': 'মক শুরু করুন',
    'start_quiz': 'দৈনিক অনুশীলন শুরু করুন',
    'attempt_now': 'এখন চেষ্টা করুন',
    'view_solutions': 'বিস্তারিত সমাধান দেখুন',
    'download_omr': 'OMR শিট ডাউনলোড করুন',
    'download_booklet': 'প্রশ্নপত্র ডাউনলোড করুন',
    'submit_test': 'টেস্ট জমা দিন',
    'next': 'পরবর্তী',
    'previous': 'পূর্ববর্তী',
    'close': 'বন্ধ করুন',
    'cancel': 'বাতিল করুন',
    'save': 'সংরক্ষণ করুন',
    'explore': 'অন্বেষণ করুন',

    // Test & Evaluation
    'free_mock': 'বিনামূল্যে মক',
    'pro_pass': 'প্রো পাস',
    'all_india_rank': 'অল ইন্ডিয়া র‍্যাঙ্ক',
    'percentile': 'পার্সেন্টাইল',
    'accuracy': 'সঠিকতা',
    'score': 'স্কোর',
    'cutoff': 'কাটঅফ',
    'answered': 'উত্তর দেওয়া হয়েছে',
    'not_answered': 'উত্তর দেওয়া হয়নি',
    'marked_review': 'পর্যালোচনার জন্য চিহ্নিত',
    'not_visited': 'পরিদর্শন করা হয়নি',
    'duration': 'সময়কাল',
    'questions': 'প্রশ্নাবলী',
    'marks': 'নম্বর',

    // Teacher & Coaching
    'teacher_portal': 'কোচিং ইনস্টিটিউট পোর্টাল',
    'educator_pass': 'শিক্ষক ও ইনস্টিটিউট পাস',
    'watermark_label': 'ইনস্টিটিউট ওয়াটারমার্ক',
    'batch_name': 'ব্যাচ নাম',
  }
};

export function t(key: string, lang: SupportedLanguage = 'en'): string {
  const dictionary = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
  return dictionary[key] || UI_TRANSLATIONS.en[key] || key;
}

// Global original text cache map for instant 100% faithful restore to English
const originalTextMap = new WeakMap<Node, string>();

export const TOKEN_REPLACEMENTS: Record<SupportedLanguage, Array<[RegExp, string]>> = {
  en: [],
  hi: [
    [/Practice 100% Free Online Mock Tests & PYQs/gi, '100% मुफ़्त ऑनलाइन मॉक टेस्ट और पिछले वर्ष के प्रश्न हल करें'],
    [/Practice Like the Real Exam: CBT Mocks & OMR Practice/gi, 'वास्तविक परीक्षा जैसा अभ्यास: सीबीटी और ओएमआर'],
    [/Practice 100% Real Exam CBTs with All-India Ranks/gi, 'ऑल इंडिया रैंक के साथ 100% असली सीबीटी परीक्षा अभ्यास करें'],
    [/Select Domain & Streams/gi, 'परीक्षा श्रेणी और विषय चुनें'],
    [/Trending Mock Test Series/gi, 'प्रचलित मॉक टेस्ट सीरीज'],
    [/Trending Mock Tests?/gi, 'प्रचलित मॉक टेस्ट'],
    [/Target Exam Series/gi, 'लक्ष्य परीक्षा सीरीज'],
    [/All Recruitment Exams/gi, 'सभी भर्ती परीक्षाएं'],
    [/Live Mega Arena/gi, 'लाइव मेगा अरीना'],
    [/Live Arena/gi, 'लाइव अरीना'],
    [/Smart Revision Notes/gi, 'स्मार्ट रिवीजन नोट्स'],
    [/Smart Chapter Notes & PDFs/gi, 'अध्यायवार नोट्स और पीडीएफ'],
    [/Spaced Smart Flashcards/gi, 'स्मार्ट रिवीजन फ्लैशकार्ड'],
    [/Daily Current Affairs/gi, 'दैनिक समसामयिकी'],
    [/Daily Habit Quiz/gi, 'दैनिक अभ्यास क्विज़'],
    [/Mistake Notebook/gi, 'गलती नोटबुक'],
    [/Starred Question Bookmarks/gi, 'बुकमार्क किए गए प्रश्न'],
    [/All India Leaderboard/gi, 'अखिल भारतीय लीडरबोर्ड'],
    [/My Results & Scorecards/gi, 'मेरे परिणाम और स्कोरकार्ड'],
    [/Helpdesk & Doubts/gi, 'सहायता और संदेह निवारण'],
    [/Exam Guides & Articles/gi, 'परीक्षा गाइड और लेख'],
    [/Coaching OMR Arena/gi, 'कोचिंग ओएमआर अरीना'],
    [/Coaching Institute Portal/gi, 'कोचिंग संस्थान पोर्टल'],
    [/Examlyn Test Pass/gi, 'एग्जामलिन टेस्ट पास'],
    [/Examlyn Pass/gi, 'एग्जामलिन पास'],
    [/Start CBT/gi, 'सीबीटी शुरू करें'],
    [/Attempt Now/gi, 'अभी हल करें'],
    [/Free Mock/gi, 'मुफ़्त मॉक'],
    [/Pro Pass/gi, 'प्रो पास'],
    [/Mock Tests?/gi, 'मॉक टेस्ट'],
    [/OMR Scan 📷/gi, 'ओएमआर स्कैन 📷'],
    [/OMR Scan/gi, 'ओएमआर स्कैन'],
    [/⚔️ Challenge/gi, '⚔️ चुनौती दें'],
    [/Challenge/gi, 'चुनौती दें'],
    [/Duration/gi, 'अवधि'],
    [/Questions?/gi, 'प्रश्न'],
    [/Total Marks/gi, 'कुल अंक'],
    [/Marks/gi, 'अंक'],
    [/Attempts?/gi, 'अभ्यर्थी'],
    [/Marking:/gi, 'अंकन:'],
    [/Reset Selection/gi, 'रीसेट करें'],
    [/Target Goal:/gi, 'लक्ष्य परीक्षा:'],
    [/Aspirant Goal:/gi, 'अभ्यर्थी लक्ष्य:'],
    [/Goal Filter Active/gi, 'लक्ष्य फ़िल्टर सक्रिय'],
    [/Show All Exams/gi, 'सभी परीक्षाएं दिखाएं'],
    [/All-India Rank/gi, 'अखिल भारतीय रैंक'],
    [/Percentile/gi, 'पर्सेंटाइल'],
    [/Accuracy/gi, 'सटीकता'],
    [/Cutoff/gi, 'कटऑफ'],
    [/Answered/gi, 'उत्तर दिया'],
    [/Not Answered/gi, 'उत्तर नहीं दिया'],
    [/Marked for Review/gi, 'समीक्षा के लिए चिह्नित'],
    [/Not Visited/gi, 'नहीं देखा'],
    [/Submit Test/gi, 'टेस्ट सबमिट करें'],
    [/Next/gi, 'आगे'],
    [/Previous/gi, 'पीछे'],
    [/Close/gi, 'बंद करें'],
    [/Save/gi, 'सहेजें'],
    [/Cancel/gi, 'रद्द करें'],
    [/Explore Exams/gi, 'परीक्षाएं देखें'],
    [/Explore/gi, 'एक्सप्लोर करें'],
    [/Dashboard/gi, 'डैशबोर्ड'],
    [/Home/gi, 'होम'],
    [/Tests/gi, 'टेस्ट'],
    [/Notes/gi, 'नोट्स'],
    [/Profile/gi, 'प्रोफ़ाइल'],
    [/Search tests, exams, notes\.\.\./gi, 'टेस्ट, परीक्षा, नोट्स खोजें...'],
    [/Search/gi, 'खोजें'],
    [/More/gi, 'अधिक'],
    [/Guest Mode/gi, 'अतिथि मोड'],
    [/Enrolled/gi, 'नामांकित'],
    [/Sign In \/ Register/gi, 'लॉग इन / पंजीकरण'],
    [/Log In/gi, 'लॉग इन'],
    [/Select Platform Language/gi, 'भाषा चुनें'],
    [/Detailed Solutions/gi, 'विस्तृत समाधान'],
    [/Printable OMR/gi, 'प्रिंट करने योग्य ओएमआर'],
    [/Pass \(₹49\)/gi, 'पास (₹49)'],
    [/From ₹49/gi, '₹49 से'],
    [/Full Mock/gi, 'फुल मॉक'],
    [/Sectional/gi, 'सेक्शनल'],
    [/Topic Wise/gi, 'टॉपिक वाइज'],
    [/Previous Year Paper/gi, 'पिछले वर्ष का पेपर'],
    [/High-Yield Repeated Pattern/gi, 'बार-बार पूछे जाने वाले प्रश्न'],
    [/Mins/gi, 'मिनट'],
    [/Total/gi, 'कुल'],
  ],
  mr: [
    [/Mock Tests?/gi, 'मॉक टेस्ट'],
    [/Practice Like the Real Exam/gi, 'खऱ्या परीक्षेसारखा सराव करा'],
    [/All Recruitment Exams/gi, 'सर्व भरती परीक्षा'],
    [/Start CBT/gi, 'सीबीटी सुरू करा'],
    [/Attempt Now/gi, 'आता सोडवा'],
    [/Free Mock/gi, 'मोफत मॉक'],
    [/Questions?/gi, 'प्रश्न'],
    [/Duration/gi, 'कालावधी'],
    [/Marks/gi, 'गुण'],
    [/More/gi, 'अधिक'],
    [/Home/gi, 'होम'],
    [/Tests/gi, 'चाचण्या'],
    [/Notes/gi, 'नोट्स'],
    [/Profile/gi, 'प्रोफाइल'],
    [/Search/gi, 'शोधा'],
  ],
  gu: [
    [/Mock Tests?/gi, 'મોક ટેસ્ટ'],
    [/All Recruitment Exams/gi, 'તમામ ભરતી પરીક્ષાઓ'],
    [/Start CBT/gi, 'CBT શરૂ કરો'],
    [/Attempt Now/gi, 'હવે શરૂ કરો'],
    [/Free Mock/gi, 'મફત મોક'],
    [/Questions?/gi, 'પ્રશ્નો'],
    [/Duration/gi, 'સમયગાળો'],
    [/Marks/gi, 'ગુણ'],
    [/More/gi, 'વધુ'],
    [/Home/gi, 'હોમ'],
    [/Tests/gi, 'ટેસ્ટ'],
    [/Notes/gi, 'નોટ્સ'],
    [/Profile/gi, 'પ્રોફાઇલ'],
    [/Search/gi, 'શોધો'],
  ],
  te: [
    [/Mock Tests?/gi, 'మాక్ టెస్ట్‌లు'],
    [/All Recruitment Exams/gi, 'అన్ని నియామక పరీక్షలు'],
    [/Start CBT/gi, 'CBT ప్రారంభించండి'],
    [/Attempt Now/gi, 'ఇప్పుడే ప్రారంభించండి'],
    [/Free Mock/gi, 'ఉచిత మాక్'],
    [/Questions?/gi, 'ప్రశ్నలు'],
    [/Duration/gi, 'వ్యవధి'],
    [/Marks/gi, 'మార్కులు'],
    [/More/gi, 'మరిన్ని'],
    [/Home/gi, 'హోమ్'],
    [/Tests/gi, 'పరీక్షలు'],
    [/Notes/gi, 'నోట్స్'],
    [/Profile/gi, 'ప్రొఫైల్'],
    [/Search/gi, 'శోధించండి'],
  ],
  bn: [
    [/Mock Tests?/gi, 'মক টেস্ট'],
    [/All Recruitment Exams/gi, 'সমস্ত নিয়োগ পরীক্ষা'],
    [/Start CBT/gi, 'CBT শুরু করুন'],
    [/Attempt Now/gi, 'এখন শুরু করুন'],
    [/Free Mock/gi, 'বিনামূল্যে মক'],
    [/Questions?/gi, 'প্রশ্নাবলী'],
    [/Duration/gi, 'সময়কাল'],
    [/Marks/gi, 'নম্বর'],
    [/More/gi, 'আরও'],
    [/Home/gi, 'হোম'],
    [/Tests/gi, 'টেস্ট'],
    [/Notes/gi, 'নোট'],
    [/Profile/gi, 'প্রোফাইল'],
    [/Search/gi, 'অনুসন্ধান করুন'],
  ],
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * IN-PLACE CLIENT-SIDE DOM TRANSLATION ENGINE (0ms Latency, Zero-Flicker)
 * Traverses text nodes and translates headings, buttons, cards, and UI text in real-time
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function translateDomInPlace(targetLang: SupportedLanguage): void {
  const dictionary = UI_TRANSLATIONS[targetLang] || UI_TRANSLATIONS.en;
  if (!document.body) return;

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'textarea' || tag === 'input') {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.closest('#google_translate_element') || parent.closest('[data-no-dom-translate="true"]')) return NodeFilter.FILTER_REJECT;
        const text = node.nodeValue?.trim();
        if (!text || text.length < 2) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let currentNode: Node | null;
  while ((currentNode = walker.nextNode())) {
    let original = originalTextMap.get(currentNode);
    if (!original) {
      original = currentNode.nodeValue || '';
      originalTextMap.set(currentNode, original);
    }

    if (targetLang === 'en') {
      if (currentNode.nodeValue !== original) {
        currentNode.nodeValue = original;
      }
    } else {
      let text = original;
      const trimmed = text.trim();

      // 1. Direct whole-string match
      if (dictionary[trimmed]) {
        text = text.replace(trimmed, dictionary[trimmed]);
      } else {
        for (const [enKey, transVal] of Object.entries(UI_TRANSLATIONS.en)) {
          if (trimmed === transVal) {
            text = text.replace(trimmed, dictionary[enKey] || transVal);
            break;
          }
        }
      }

      // 2. Substring & Keyword pattern token replacements
      const tokens = TOKEN_REPLACEMENTS[targetLang] || [];
      for (let i = 0; i < tokens.length; i++) {
        const [pattern, replacement] = tokens[i];
        if (pattern.test(text)) {
          text = text.replace(pattern, replacement);
        }
      }

      if (text !== original) {
        currentNode.nodeValue = text;
      }
    }
  }
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * HEADLESS DOM TRANSLATION TRIGGER (ZERO REFRESH, 100% IN-PLACE DOM TRANSFORMATION)
 * Dual-Engine: Instant In-Place DOM Transformer + Headless Google Translate Bridge
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function changePlatformLanguage(targetLang: SupportedLanguage): void {
  try {
    localStorage.setItem('examlyn_lang', targetLang);
    localStorage.setItem('examlyn_preferred_lang', targetLang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = targetLang;
    }
  } catch (_) {}

  // 1. Instant In-Place Text Node DOM transformation (skips [data-no-dom-translate] question bodies)
  translateDomInPlace(targetLang);

  // 2. Global Headless Google Translate Trigger (Web fallback only — React handles bilingual tests natively)
  if (typeof (window as any).triggerGlobalTranslate === 'function') {
    (window as any).triggerGlobalTranslate(targetLang);
  }

  // 3. Fallback direct combo selector
  const combo = (document.querySelector('.goog-te-combo') || document.querySelector('#google_translate_element select')) as HTMLSelectElement | null;
  if (combo) {
    combo.value = targetLang;
    combo.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
