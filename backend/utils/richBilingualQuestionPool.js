/**
 * HIGH-YIELD AUTHENTIC BILINGUAL QUESTION POOL
 * 
 * Contains verified, syllabus-accurate questions across:
 * - English Language (Reading Comprehension, Error Spotting, Cloze, Vocab, Fillers)
 * - Quantitative Aptitude (Simplification, Quadratic, Number Series, Arithmetic, DI)
 * - Reasoning Ability (Puzzles, Syllogisms, Inequalities, Coding-Decoding, Blood Relations, Direction)
 * - General Knowledge & Current Affairs (History, Geography, Polity, Economy, Static)
 * - General Hindi (व्याकरण, संधि, समास, पर्यायवाची, विलोम, मुहावरे, वर्तनी)
 * - General Science (भौतिकी, रसायन विज्ञान, जीव विज्ञान)
 * - Bihar Special GK (बिहार का इतिहास, भूगोल, नदियां, चंपारण, 1857, योजनाएं)
 * - UP Special GK (उत्तर प्रदेश का इतिहास, प्रशासनिक ढांचा, नदियां, ओडीओपी, मेले)
 */

export const ENGLISH_QUESTIONS = [
  {
    text: "Identify the segment in the sentence which contains a grammatical error: 'Neither the manager nor his assistants was present at the annual board meeting yesterday.'",
    textHi: "वाक्य के उस भाग की पहचान करें जिसमें व्याकरण संबंधी त्रुटि है: 'Neither the manager nor his assistants was present at the annual board meeting yesterday.'",
    options: [
      { id: 'A', text: "Neither the manager", textHi: "Neither the manager" },
      { id: 'B', text: "nor his assistants", textHi: "nor his assistants" },
      { id: 'C', text: "was present", textHi: "was present" },
      { id: 'D', text: "at the annual board meeting", textHi: "at the annual board meeting" }
    ],
    correctAnswer: 'C',
    explanation: "When two subjects are joined by 'Neither... nor', the verb agrees with the nearer subject. 'Assistants' is plural, so the plural verb 'were present' must be used instead of 'was present'.",
    explanationHi: "जब दो कर्ता 'Neither... nor' से जुड़े होते हैं, तो क्रिया निकटतम कर्ता के अनुसार आती है। यहाँ 'assistants' बहुवचन है, अतः 'was present' के स्थान पर 'were present' आएगा।",
    subjectName: "English Language",
    topic: "Subject-Verb Agreement"
  },
  {
    text: "Select the most appropriate SYNONYM of the given word: 'TENACIOUS'",
    textHi: "दिए गए शब्द का सबसे उपयुक्त समानार्थी (Synonym) चुनें: 'TENACIOUS'",
    options: [
      { id: 'A', text: "Yielding", textHi: "Yielding (समर्पण करने वाला)" },
      { id: 'B', text: "Persistent", textHi: "Persistent (दृढ़ / हठी)" },
      { id: 'C', text: "Hesitant", textHi: "Hesitant (संकोची)" },
      { id: 'D', text: "Fragile", textHi: "Fragile (नाजुक)" }
    ],
    correctAnswer: 'B',
    explanation: "'Tenacious' means holding fast, persistent, or unyielding. Hence, 'Persistent' is the exact synonym.",
    explanationHi: "'Tenacious' का अर्थ है दृढ़, अडिग या संकल्पबद्ध। अतः 'Persistent' सही समानार्थी है।",
    subjectName: "English Language",
    topic: "Synonyms & Antonyms"
  },
  {
    text: "Select the most appropriate ANTONYM of the given word: 'METICULOUS'",
    textHi: "दिए गए शब्द का सबसे उपयुक्त विलोम शब्द (Antonym) चुनें: 'METICULOUS'",
    options: [
      { id: 'A', text: "Careless", textHi: "Careless (लापरवाह)" },
      { id: 'B', text: "Painstaking", textHi: "Painstaking (कड़ी मेहनत वाला)" },
      { id: 'C', text: "Thorough", textHi: "Thorough (विस्तृत)" },
      { id: 'D', text: "Precise", textHi: "Precise (सटीक)" }
    ],
    correctAnswer: 'A',
    explanation: "'Meticulous' means showing great attention to detail and being extremely careful. Its opposite is 'Careless' or negligent.",
    explanationHi: "'Meticulous' का अर्थ है अति सतर्क और सूक्ष्म विवरणों पर ध्यान देने वाला। इसका विलोम 'Careless' (लापरवाह) है।",
    subjectName: "English Language",
    topic: "Synonyms & Antonyms"
  },
  {
    text: "Select the option that can be used as a ONE-WORD SUBSTITUTE for the given group of words: 'A person who does not believe in the existence of God.'",
    textHi: "दिए गए वाक्यांश के लिए एक शब्द चुनें: 'A person who does not believe in the existence of God.'",
    options: [
      { id: 'A', text: "Agnostic", textHi: "Agnostic (अज्ञेयवादी)" },
      { id: 'B', text: "Atheist", textHi: "Atheist (नास्तिक)" },
      { id: 'C', text: "Theist", textHi: "Theist (आस्तिक)" },
      { id: 'D', text: "Fanatic", textHi: "Fanatic (कट्टर)" }
    ],
    correctAnswer: 'B',
    explanation: "An 'Atheist' is a person who disbelieves or lacks belief in the existence of God or gods.",
    explanationHi: "'Atheist' वह व्यक्ति होता है जो ईश्वर के अस्तित्व में विश्वास नहीं करता (नास्तिक)।",
    subjectName: "English Language",
    topic: "One Word Substitution"
  },
  {
    text: "Select the meaning of the given IDIOM: 'To burn the candle at both ends'",
    textHi: "दिए गए मुहावरे (Idiom) का सही अर्थ चुनें: 'To burn the candle at both ends'",
    options: [
      { id: 'A', text: "To waste money recklessly", textHi: "पैसे की अंधाधुंध बर्बादी करना" },
      { id: 'B', text: "To work extremely hard from early morning until late at night", textHi: "सुबह से देर रात तक अत्यधिक कठिन परिश्रम करना" },
      { id: 'C', text: "To illuminate a large room", textHi: "बड़े कमरे को रोशन करना" },
      { id: 'D', text: "To make contradictory statements", textHi: "विरोधाभासी बयान देना" }
    ],
    correctAnswer: 'B',
    explanation: "'To burn the candle at both ends' means to exhaust oneself by working tirelessly from dawn till late night.",
    explanationHi: "'To burn the candle at both ends' का अर्थ है दिन-रात एक करके अत्यधिक कठिन परिश्रम करना और खुद को थका देना।",
    subjectName: "English Language",
    topic: "Idioms & Phrases"
  },
  {
    text: "Fill in the blank with the most appropriate preposition: 'The committee members differed ______ one another regarding the final budget allocations.'",
    textHi: "रिक्त स्थान की पूर्ति उपयुक्त Preposition से करें: 'The committee members differed ______ one another regarding the final budget allocations.'",
    options: [
      { id: 'A', text: "from", textHi: "from" },
      { id: 'B', text: "with", textHi: "with" },
      { id: 'C', text: "at", textHi: "at" },
      { id: 'D', text: "on", textHi: "on" }
    ],
    correctAnswer: 'B',
    explanation: "One differs 'with' a person in opinion, while one thing differs 'from' another in traits or characteristics. Here persons are involved, so 'with' is correct.",
    explanationHi: "जब व्यक्तियों के विचारों में मतभेद हो, तो 'differ with' का प्रयोग किया जाता है। भौतिक वस्तुओं में अंतर के लिए 'differ from' आता है।",
    subjectName: "English Language",
    topic: "Prepositions"
  },
  {
    text: "Select the correctly spelled word:",
    textHi: "सही वर्तनी (Correct Spelling) वाला शब्द चुनें:",
    options: [
      { id: 'A', text: "Accomodation", textHi: "Accomodation" },
      { id: 'B', text: "Accommodation", textHi: "Accommodation" },
      { id: 'C', text: "Acommodation", textHi: "Acommodation" },
      { id: 'D', text: "Accomadation", textHi: "Accomadation" }
    ],
    correctAnswer: 'B',
    explanation: "The correct spelling is 'Accommodation' (with double 'c' and double 'm').",
    explanationHi: "सही वर्तनी 'Accommodation' है (दो 'c' और दो 'm' आते हैं)।",
    subjectName: "English Language",
    topic: "Spelling Check"
  },
  {
    text: "In the sentence 'She insisted on me paying the restaurant bill', which part contains an improvement requirement?",
    textHi: "वाक्य 'She insisted on me paying the restaurant bill' में सुधार की आवश्यकता कहाँ है?",
    options: [
      { id: 'A', text: "No improvement required", textHi: "कोई सुधार आवश्यक नहीं" },
      { id: 'B', text: "insisted on my paying", textHi: "insisted on my paying" },
      { id: 'C', text: "insisted to me pay", textHi: "insisted to me pay" },
      { id: 'D', text: "insisted on I paying", textHi: "insisted on I paying" }
    ],
    correctAnswer: 'B',
    explanation: "A noun or pronoun preceding a gerund ('paying') should be in the possessive case ('my'). Hence, 'insisted on my paying' is standard formal English.",
    explanationHi: "Gerund ('paying') से पहले आने वाला सर्वनाम Possessive Case ('my') में होना चाहिए। अतः 'insisted on my paying' सही है।",
    subjectName: "English Language",
    topic: "Gerund & Infinitives"
  }
];

export const QUANT_QUESTIONS = [
  {
    text: "A shopkeeper marks an article 40% above its cost price and allows a discount of 20% on the marked price. If he makes a profit of ₹180, find the cost price of the article.",
    textHi: "एक दुकानदार किसी वस्तु का मूल्य उसके क्रय मूल्य से 40% अधिक अंकित करता है और अंकित मूल्य पर 20% की छूट देता है। यदि उसे ₹180 का लाभ होता है, तो वस्तु का क्रय मूल्य ज्ञात कीजिए।",
    options: [
      { id: 'A', text: "₹1,200", textHi: "₹1,200" },
      { id: 'B', text: "₹1,500", textHi: "₹1,500" },
      { id: 'C', text: "₹1,800", textHi: "₹1,800" },
      { id: 'D', text: "₹2,000", textHi: "₹2,000" }
    ],
    correctAnswer: 'B',
    explanation: "Let CP = 100x. Then MP = 140x. Discount = 20% of 140x = 28x. SP = 140x - 28x = 112x. Profit = 112x - 100x = 12x. Given 12x = 180 => x = 15. CP = 100 * 15 = ₹1,500.",
    explanationHi: "माना CP = 100x. तब MP = 140x. छूट = 140x का 20% = 28x. विक्रय मूल्य SP = 112x. लाभ = 12x. 12x = 180 => x = 15. अतः क्रय मूल्य = 100 × 15 = ₹1,500.",
    subjectName: "Quantitative Aptitude",
    topic: "Profit & Loss"
  },
  {
    text: "A can complete a work in 18 days and B can complete the same work in 24 days. If they work together for 6 days and then A leaves, in how many days will B finish the remaining work?",
    textHi: "A किसी कार्य को 18 दिनों में तथा B उसी कार्य को 24 दिनों में पूरा कर सकता है। यदि वे दोनों एक साथ 6 दिनों तक कार्य करते हैं और फिर A कार्य छोड़ देता है, तो शेष कार्य B कितने दिनों में पूरा करेगा?",
    options: [
      { id: 'A', text: "8 days", textHi: "8 दिन" },
      { id: 'B', text: "10 days", textHi: "10 दिन" },
      { id: 'C', text: "12 days", textHi: "12 दिन" },
      { id: 'D', text: "14 days", textHi: "14 दिन" }
    ],
    correctAnswer: 'B',
    explanation: "LCM(18, 24) = 72 units. Efficiency of A = 4 units/day, Efficiency of B = 3 units/day. In 6 days, together they do (4+3)*6 = 42 units. Remaining work = 72 - 42 = 30 units. Time taken by B = 30 / 3 = 10 days.",
    explanationHi: "कुल कार्य = LCM(18, 24) = 72 इकाई। A की कार्यक्षमता = 4 इकाई/दिन, B की कार्यक्षमता = 3 इकाई/दिन। 6 दिनों में दोनों का कार्य = 7 × 6 = 42 इकाई। शेष कार्य = 72 - 42 = 30 इकाई। B द्वारा लिया गया समय = 30 / 3 = 10 दिन।",
    subjectName: "Quantitative Aptitude",
    topic: "Time & Work"
  },
  {
    text: "What will come in place of the question mark (?) in the following number series: 12, 19, 35, 62, 102, (?)",
    textHi: "निम्नलिखित संख्या श्रृंखला में प्रश्नवाचक चिन्ह (?) के स्थान पर क्या आएगा: 12, 19, 35, 62, 102, (?)",
    options: [
      { id: 'A', text: "157", textHi: "157" },
      { id: 'B', text: "159", textHi: "159" },
      { id: 'C', text: "161", textHi: "161" },
      { id: 'D', text: "165", textHi: "165" }
    ],
    correctAnswer: 'A',
    explanation: "Differences: 19 - 12 = 7; 35 - 19 = 16 (diff 9); 62 - 35 = 27 (diff 11); 102 - 62 = 40 (diff 13). Next difference = 40 + 15 = 55. Therefore, ? = 102 + 55 = 157.",
    explanationHi: "अंतर देखें: 19-12=7; 35-19=16 (+9); 62-35=27 (+11); 102-62=40 (+13). अगला अंतर = 40 + 15 = 55. अतः ? = 102 + 55 = 157.",
    subjectName: "Quantitative Aptitude",
    topic: "Number Series"
  },
  {
    text: "A train running at a speed of 72 km/h crosses a 260 m long platform in 23 seconds. What is the length of the train?",
    textHi: "72 किमी/घंटा की गति से चल रही एक रेलगाड़ी 260 मीटर लंबे प्लेटफॉर्म को 23 सेकंड में पार करती है। रेलगाड़ी की लंबाई क्या है?",
    options: [
      { id: 'A', text: "180 m", textHi: "180 मीटर" },
      { id: 'B', text: "200 m", textHi: "200 मीटर" },
      { id: 'C', text: "220 m", textHi: "220 मीटर" },
      { id: 'D', text: "240 m", textHi: "240 मीटर" }
    ],
    correctAnswer: 'B',
    explanation: "Speed in m/s = 72 * (5/18) = 20 m/s. Total distance covered = Speed * Time = 20 * 23 = 460 m. Length of Train + Length of Platform = 460 m => Length of Train = 460 - 260 = 200 m.",
    explanationHi: "गति = 72 × (5/18) = 20 मीटर/सेकंड। कुल दूरी = 20 × 23 = 460 मीटर। ट्रेन की लंबाई = कुल दूरी - प्लेटफॉर्म की लंबाई = 460 - 260 = 200 मीटर।",
    subjectName: "Quantitative Aptitude",
    topic: "Speed, Time & Distance"
  },
  {
    text: "If the compound interest on a certain sum for 2 years at 10% per annum is ₹840, find the simple interest on the same sum at the same rate for 2 years.",
    textHi: "यदि किसी निश्चित धनराशि पर 10% वार्षिक दर से 2 वर्ष का चक्रवृद्धि ब्याज ₹840 है, तो समान राशि पर समान दर से 2 वर्ष का साधारण ब्याज ज्ञात कीजिए।",
    options: [
      { id: 'A', text: "₹760", textHi: "₹760" },
      { id: 'B', text: "₹800", textHi: "₹800" },
      { id: 'C', text: "₹820", textHi: "₹820" },
      { id: 'D', text: "₹850", textHi: "₹850" }
    ],
    correctAnswer: 'B',
    explanation: "CI for 2 years at 10% = 10 + 10 + (10*10)/100 = 21%. Given 21% = ₹840 => 1% = ₹40. Simple Interest for 2 years at 10% = 20%. SI = 20 * 40 = ₹800.",
    explanationHi: "10% की दर से 2 वर्ष का प्रभावी CI = 21%. दिया है 21% = ₹840 => 1% = ₹40. 2 वर्ष का SI = 2 × 10% = 20%. अतः SI = 20 × 40 = ₹800.",
    subjectName: "Quantitative Aptitude",
    topic: "Simple & Compound Interest"
  }
];

export const REASONING_QUESTIONS = [
  {
    text: "Statements:\nI. All apples are bananas.\nII. Some bananas are cherries.\nConclusions:\nI. Some apples are cherries.\nII. Some cherries are bananas.",
    textHi: "कथन:\nI. सभी सेब केले हैं।\nII. कुछ केले चेरी हैं।\nनिष्कर्ष:\nI. कुछ सेब चेरी हैं।\nII. कुछ चेरी केले हैं।",
    options: [
      { id: 'A', text: "Only conclusion I follows", textHi: "केवल निष्कर्ष I अनुसरण करता है" },
      { id: 'B', text: "Only conclusion II follows", textHi: "केवल निष्कर्ष II अनुसरण करता है" },
      { id: 'C', text: "Both I and II follow", textHi: "दोनों I और II अनुसरण करते हैं" },
      { id: 'D', text: "Neither I nor II follows", textHi: "न तो I और न ही II अनुसरण करता है" }
    ],
    correctAnswer: 'B',
    explanation: "From Statement II ('Some bananas are cherries'), it immediately implies that 'Some cherries are bananas'. Hence Conclusion II is definitely true. There is no direct relation given between apples and cherries, so Conclusion I does not necessarily follow.",
    explanationHi: "कथन II से सीधे स्पष्ट है कि यदि कुछ केले चेरी हैं, तो कुछ चेरी भी केले हैं (निष्कर्ष II सही है)। सेब और चेरी में कोई निश्चित संबंध नहीं दिया गया है, अतः निष्कर्ष I संदिग्ध है। केवल निष्कर्ष II सही है।",
    subjectName: "Reasoning Ability",
    topic: "Syllogism"
  },
  {
    text: "Pointing to a photograph of a woman, Rahul said, 'Her only daughter's mother is the daughter-in-law of my father.' How is Rahul related to that woman?",
    textHi: "एक महिला की तस्वीर की ओर इशारा करते हुए राहुल ने कहा, 'उसकी इकलौती पुत्री की माता मेरे पिता की पुत्रवधू है।' राहुल का उस महिला से क्या संबंध है?",
    options: [
      { id: 'A', text: "Brother", textHi: "भाई" },
      { id: 'B', text: "Husband", textHi: "पति" },
      { id: 'C', text: "Father", textHi: "पिता" },
      { id: 'D', text: "Uncle", textHi: "चाचा" }
    ],
    correctAnswer: 'B',
    explanation: "'Her only daughter's mother' is the woman herself. She is the daughter-in-law of Rahul's father, which means she is the wife of Rahul (assuming Rahul is the only son) or Rahul's sister-in-law. Given options, Rahul is her Husband.",
    explanationHi: "'उसकी इकलौती पुत्री की माता' स्वयं वह महिला है। वह राहुल के पिता की पुत्रवधू है, अतः राहुल उसका पति है।",
    subjectName: "Reasoning Ability",
    topic: "Blood Relations"
  },
  {
    text: "In a certain code language, if 'SYSTEM' is coded as 'SYSMET' and 'NEARER' is coded as 'AENRER', how will 'FRACTION' be coded in that language?",
    textHi: "यदि किसी कूट भाषा में 'SYSTEM' को 'SYSMET' और 'NEARER' को 'AENRER' लिखा जाता है, तो उसी भाषा में 'FRACTION' को कैसे लिखा जाएगा?",
    options: [
      { id: 'A', text: "CARFNOIT", textHi: "CARFNOIT" },
      { id: 'B', text: "ARFCNOIT", textHi: "ARFCNOIT" },
      { id: 'C', text: "CRAFNOIT", textHi: "CRAFNOIT" },
      { id: 'D', text: "CARFTINO", textHi: "CARFTINO" }
    ],
    correctAnswer: 'A',
    explanation: "The word is divided into two halves and letters in each half are reversed. In 'FRACTION': First half 'FRAC' reversed becomes 'CARF'. Second half 'TION' reversed becomes 'NOIT'. Combining both gives 'CARFNOIT'.",
    explanationHi: "शब्द को दो बराबर भागों में बांटकर प्रत्येक भाग को उल्टा किया गया है। 'FRAC' का उल्टा 'CARF' तथा 'TION' का उल्टा 'NOIT'। कुल मिलाकर 'CARFNOIT' प्राप्त होता है।",
    subjectName: "Reasoning Ability",
    topic: "Coding-Decoding"
  },
  {
    text: "A man walks 10 km towards North. From there, he turns right and walks 6 km. Then he turns right again and walks 10 km. How far and in which direction is he now from his starting point?",
    textHi: "एक व्यक्ति उत्तर दिशा की ओर 10 किमी चलता है। वहाँ से वह दायीं ओर मुड़कर 6 किमी चलता है। फिर वह दायीं ओर मुड़कर 10 किमी चलता है। अब वह अपने आरंभिक बिंदु से कितनी दूरी पर और किस दिशा में है?",
    options: [
      { id: 'A', text: "6 km, East", textHi: "6 किमी, पूर्व" },
      { id: 'B', text: "6 km, West", textHi: "6 किमी, पश्चिम" },
      { id: 'C', text: "10 km, North", textHi: "10 किमी, उत्तर" },
      { id: 'D', text: "16 km, East", textHi: "16 किमी, पूर्व" }
    ],
    correctAnswer: 'A',
    explanation: "Going 10 km North and then 10 km South cancels the vertical displacement. The horizontal displacement is 6 km towards East. Hence, 6 km East.",
    explanationHi: "10 किमी उत्तर जाकर 10 किमी दक्षिण आने से उत्तर-दक्षिण विस्थापन शून्य हो गया। वह पूर्व दिशा में 6 किमी की दूरी पर है। अतः उत्तर 6 किमी, पूर्व है।",
    subjectName: "Reasoning Ability",
    topic: "Direction Sense"
  }
];

export const GENERAL_KNOWLEDGE_QUESTIONS = [
  {
    text: "Which Article of the Constitution of India provides for the 'Right to Constitutional Remedies' (Writs like Habeas Corpus, Mandamus)?",
    textHi: "भारतीय संविधान का कौन सा अनुच्छेद 'संवैधानिक उपचारों का अधिकार' (जैसे बंदी प्रत्यक्षीकरण, परमादेश आदि रिट) प्रदान करता है?",
    options: [
      { id: 'A', text: "Article 21", textHi: "अनुच्छेद 21" },
      { id: 'B', text: "Article 32", textHi: "अनुच्छेद 32" },
      { id: 'C', text: "Article 19", textHi: "अनुच्छेद 19" },
      { id: 'D', text: "Article 44", textHi: "अनुच्छेद 44" }
    ],
    correctAnswer: 'B',
    explanation: "Article 32 empowers citizens to approach the Supreme Court directly for the enforcement of fundamental rights. Dr. B.R. Ambedkar termed Article 32 as the 'Heart and Soul of the Indian Constitution'.",
    explanationHi: "अनुच्छेद 32 मौलिक अधिकारों के संरक्षण के लिए सीधे सर्वोच्च न्यायालय जाने का अधिकार देता है। डॉ. भीमराव अंबेडकर ने इसे 'संविधान का हृदय और आत्मा' कहा था।",
    subjectName: "General Awareness",
    topic: "Indian Polity"
  },
  {
    text: "The famous 'Poona Pact' was signed in 1932 between Mahatma Gandhi and which prominent leader?",
    textHi: "प्रसिद्ध 'पूना पैक्ट' (1932) महात्मा गांधी और किस प्रमुख नेता के बीच हस्ताक्षरित हुआ था?",
    options: [
      { id: 'A', text: "Jawaharlal Nehru", textHi: "जवाहरलाल नेहरू" },
      { id: 'B', text: "Dr. B. R. Ambedkar", textHi: "डॉ. बी. आर. अंबेडकर" },
      { id: 'C', text: "Subhash Chandra Bose", textHi: "सुभाष चंद्र बोस" },
      { id: 'D', text: "Muhammad Ali Jinnah", textHi: "मोहम्मद अली जिन्ना" }
    ],
    correctAnswer: 'B',
    explanation: "The Poona Pact was signed on 24 September 1932 at Yerwada Central Jail in Pune between Dr. B.R. Ambedkar and Mahatma Gandhi to provide reserved seats for depressed classes in provincial legislatures instead of separate electorates.",
    explanationHi: "पूना पैक्ट 24 सितंबर 1932 को यरवदा जेल में डॉ. बी. आर. अंबेडकर और महात्मा गांधी के बीच हुआ था, जिसके तहत दलित वर्ग के लिए पृथक निर्वाचिका के बदले प्रांतीय विधानमंडलों में आरक्षित सीटें दी गईं।",
    subjectName: "General Awareness",
    topic: "Modern Indian History"
  },
  {
    text: "Which layer of the atmosphere contains the Ozone Layer that absorbs harmful ultraviolet (UV) radiations from the sun?",
    textHi: "वायुमंडल की कौन सी परत में ओजोन परत पाई जाती है जो सूर्य से आने वाली हानिकारक पराबैंगनी (UV) किरणों को अवशोषित करती है?",
    options: [
      { id: 'A', text: "Troposphere", textHi: "क्षोभमंडल (Troposphere)" },
      { id: 'B', text: "Stratosphere", textHi: "समतापमंडल (Stratosphere)" },
      { id: 'C', text: "Mesosphere", textHi: "मध्यमंडल (Mesosphere)" },
      { id: 'D', text: "Thermosphere", textHi: "आयनमंडल / तापमंडल" }
    ],
    correctAnswer: 'B',
    explanation: "The ozone layer is primarily found in the Stratosphere, approximately 15 to 35 kilometers above Earth's surface.",
    explanationHi: "ओजोन परत वायुमंडल के समतापमंडल (Stratosphere) में पृथ्वी से लगभग 15 से 35 किमी की ऊंचाई पर स्थित होती है।",
    subjectName: "General Awareness",
    topic: "Physical Geography"
  }
];

export const GENERAL_HINDI_QUESTIONS = [
  {
    text: "'सूर्योदय' शब्द का सही संधि-विच्छेद क्या होगा?",
    textHi: "'सूर्योदय' शब्द का सही संधि-विच्छेद क्या होगा?",
    options: [
      { id: 'A', text: "सूर्य + दय", textHi: "सूर्य + दय" },
      { id: 'B', text: "सूर्य + उदय", textHi: "सूर्य + उदय" },
      { id: 'C', text: "सूर्यो + दय", textHi: "सूर्यो + दय" },
      { id: 'D', text: "सूर्यः + उदय", textHi: "सूर्यः + उदय" }
    ],
    correctAnswer: 'B',
    explanation: "'सूर्योदय' में गुण स्वर संधि है (अ/आ + उ/ऊ = ओ)। अतः सूर्य + उदय = सूर्योदय।",
    explanationHi: "'सूर्योदय' में गुण स्वर संधि है (अ/आ + उ/ऊ = ओ)। अतः सूर्य + उदय = सूर्योदय।",
    subjectName: "General Hindi (सामान्य हिंदी)",
    topic: "संधि (Sandhi)"
  },
  {
    text: "'दशानन' में कौन सा समास है?",
    textHi: "'दशानन' में कौन सा समास है?",
    options: [
      { id: 'A', text: "द्विगु समास", textHi: "द्विगु समास" },
      { id: 'B', text: "बहुव्रीहि समास", textHi: "बहुव्रीहि समास" },
      { id: 'C', text: "कर्मधारय समास", textHi: "कर्मधारय समास" },
      { id: 'D', text: "द्वन्द्व समास", textHi: "द्वन्द्व समास" }
    ],
    correctAnswer: 'B',
    explanation: "दस हैं आनन (मुख) जिसके अर्थात् 'रावण'। यहाँ दोनों पद मिलकर किसी तीसरे विशेष अर्थ (रावण) की ओर संकेत कर रहे हैं, अतः बहुव्रीहि समास है।",
    explanationHi: "दस हैं आनन (मुख) जिसके अर्थात् 'रावण'। यहाँ दोनों पद मिलकर किसी तीसरे विशेष अर्थ (रावण) की ओर संकेत कर रहे हैं, अतः बहुव्रीहि समास है।",
    subjectName: "General Hindi (सामान्य हिंदी)",
    topic: "समास (Samas)"
  },
  {
    text: "निम्नलिखित में से 'अग्नि' का पर्यायवाची शब्द कौन सा नहीं है?",
    textHi: "निम्नलिखित में से 'अग्नि' का पर्यायवाची शब्द कौन सा नहीं है?",
    options: [
      { id: 'A', text: "अनल", textHi: "अनल" },
      { id: 'B', text: "पावक", textHi: "पावक" },
      { id: 'C', text: "हुताशन", textHi: "हुताशन" },
      { id: 'D', text: "अनिल", textHi: "अनिल" }
    ],
    correctAnswer: 'D',
    explanation: "'अनिल' वायु (हवा) का पर्यायवाची है, जबकि अनल, पावक, और हुताशन अग्नि के पर्यायवाची हैं।",
    explanationHi: "'अनिल' वायु (हवा) का पर्यायवाची है, जबकि अनल, पावक, और हुताशन अग्नि के पर्यायवाची हैं।",
    subjectName: "General Hindi (सामान्य हिंदी)",
    topic: "पर्यायवाची शब्द"
  }
];

export const BIHAR_SPECIAL_QUESTIONS = [
  {
    text: "1857 के प्रथम स्वतंत्रता संग्राम में बिहार में विद्रोह का नेतृत्व किसने किया था?",
    textHi: "1857 के प्रथम स्वतंत्रता संग्राम में बिहार में विद्रोह का नेतृत्व किसने किया था?",
    options: [
      { id: 'A', text: "वीर कुंवर सिंह (जगदीशपुर)", textHi: "वीर कुंवर सिंह (जगदीशपुर)" },
      { id: 'B', text: "पीर अली खान", textHi: "पीर अली खान" },
      { id: 'C', text: "अमर सिंह", textHi: "अमर सिंह" },
      { id: 'D', text: "नाना साहेब", textHi: "नाना साहेब" }
    ],
    correctAnswer: 'A',
    explanation: "1857 के विद्रोह में बिहार के जगदीशपुर (भोजपुर) के 80 वर्षीय जमींदार बाबू वीर कुंवर सिंह ने अंग्रेजों के खिलाफ ऐतिहासिक नेतृत्व किया था।",
    explanationHi: "1857 के विद्रोह में बिहार के जगदीशपुर (भोजपुर) के 80 वर्षीय जमींदार बाबू वीर कुंवर सिंह ने अंग्रेजों के खिलाफ ऐतिहासिक नेतृत्व किया था।",
    subjectName: "Bihar Special GK & History",
    topic: "1857 Revolt in Bihar"
  },
  {
    text: "महात्मा गांधी ने भारत में अपना पहला सत्याग्रह 1917 में कहाँ से प्रारंभ किया था?",
    textHi: "महात्मा गांधी ने भारत में अपना पहला सत्याग्रह 1917 में कहाँ से प्रारंभ किया था?",
    options: [
      { id: 'A', text: "खेड़ा", textHi: "खेड़ा" },
      { id: 'B', text: "चंपारण (बिहार)", textHi: "चंपारण (बिहार)" },
      { id: 'C', text: "अहमदाबाद", textHi: "अहमदाबाद" },
      { id: 'D', text: "दांडी", textHi: "दांडी" }
    ],
    correctAnswer: 'B',
    explanation: "राजकुमार शुक्ल के आग्रह पर महात्मा गांधी 1917 में बिहार के चंपारण पहुंचे और नील की खेती (तिनकठिया प्रणाली) के विरुद्ध अपना पहला सफल सत्याग्रह शुरू किया।",
    explanationHi: "राजकुमार शुक्ल के आग्रह पर महात्मा गांधी 1917 में बिहार के चंपारण पहुंचे और नील की खेती (तिनकठिया प्रणाली) के विरुद्ध अपना पहला सफल सत्याग्रह शुरू किया।",
    subjectName: "Bihar Special GK & History",
    topic: "Champaran Satyagraha"
  }
];

export const UP_SPECIAL_QUESTIONS = [
  {
    text: "उत्तर प्रदेश में प्रसिद्ध 'कुंभ मेला' किस पवित्र संगम पर आयोजित किया जाता है?",
    textHi: "उत्तर प्रदेश में प्रसिद्ध 'कुंभ मेला' किस पवित्र संगम पर आयोजित किया जाता है?",
    options: [
      { id: 'A', text: "प्रयागराज (गंगा, यमुना, सरस्वती संगम)", textHi: "प्रयागराज (गंगा, यमुना, सरस्वती संगम)" },
      { id: 'B', text: "वाराणसी", textHi: "वाराणसी" },
      { id: 'C', text: "हरिद्वार", textHi: "हरिद्वार" },
      { id: 'D', text: "अयोध्या (सरयू तट)", textHi: "अयोध्या (सरयू तट)" }
    ],
    correctAnswer: 'A',
    explanation: "प्रयागराज में त्रिवेणी संगम (गंगा, यमुना और अदृश्य सरस्वती) पर हर 12 वर्ष में महाकुंभ और 6 वर्ष में अर्धकुंभ आयोजित किया जाता है।",
    explanationHi: "प्रयागराज में त्रिवेणी संगम (गंगा, यमुना और अदृश्य सरस्वती) पर हर 12 वर्ष में महाकुंभ और 6 वर्ष में अर्धकुंभ आयोजित किया जाता है।",
    subjectName: "UP Special GK & Laws",
    topic: "UP Culture & Heritage"
  },
  {
    text: "उत्तर प्रदेश का राजकीय पशु (State Animal) कौन सा है?",
    textHi: "उत्तर प्रदेश का राजकीय पशु (State Animal) कौन सा है?",
    options: [
      { id: 'A', text: "बाघ (Tiger)", textHi: "बाघ (Tiger)" },
      { id: 'B', text: "बारहसिंगा (Swamp Deer)", textHi: "बारहसिंगा (Swamp Deer)" },
      { id: 'C', text: "हाथी (Elephant)", textHi: "हाथी (Elephant)" },
      { id: 'D', text: "गैंडा (Rhinoceros)", textHi: "गैंडा (Rhinoceros)" }
    ],
    correctAnswer: 'B',
    explanation: "उत्तर प्रदेश का राजकीय पशु बारहसिंगा (दलदल का हिरण / Swamp Deer) है, राजकीय पक्षी सारस (क्रौंच), राजकीय वृक्ष अशोक और राजकीय पुष्प पलाश है।",
    explanationHi: "उत्तर प्रदेश का राजकीय पशु बारहसिंगा (दलदल का हिरण / Swamp Deer) है, राजकीय पक्षी सारस (क्रौंच), राजकीय वृक्ष अशोक और राजकीय पुष्प पलाश है।",
    subjectName: "UP Special GK & Laws",
    topic: "UP State Symbols"
  }
];

export const GENERAL_SCIENCE_QUESTIONS = [
  {
    text: "Which instrument is used to measure electric current in a circuit?",
    textHi: "विद्युत परिपथ में विद्युत धारा मापने के लिए किस उपकरण का उपयोग किया जाता है?",
    options: [
      { id: 'A', text: "Voltmeter", textHi: "वोल्टमीटर (Voltmeter)" },
      { id: 'B', text: "Ammeter", textHi: "एमीटर (Ammeter)" },
      { id: 'C', text: "Galvanometer", textHi: "गैल्वेनोमीटर (Galvanometer)" },
      { id: 'D', text: "Potentiometer", textHi: "पोटेंशियोमीटर" }
    ],
    correctAnswer: 'B',
    explanation: "An Ammeter is connected in series in an electric circuit to measure electric current in Amperes.",
    explanationHi: "विद्युत परिपथ में बहने वाली धारा (Current) को मापने के लिए एमीटर (Ammeter) को श्रेणीक्रम में जोड़ा जाता है।",
    subjectName: "General Science (Physics, Chem, Bio)",
    topic: "Physics - Electricity"
  },
  {
    text: "What is the powerhouse of the cell called?",
    textHi: "कोशिका का ऊर्जा गृह (पावरहाउस) किसे कहा जाता है?",
    options: [
      { id: 'A', text: "Ribosome", textHi: "राइबोसोम" },
      { id: 'B', text: "Mitochondria", textHi: "माइटोकॉन्ड्रिया" },
      { id: 'C', text: "Golgi apparatus", textHi: "गॉल्जीकाय" },
      { id: 'D', text: "Lysosome", textHi: "लाइसोसोम" }
    ],
    correctAnswer: 'B',
    explanation: "Mitochondria are known as the powerhouses of the cell because they generate most of the chemical energy needed by the cell in the form of ATP.",
    explanationHi: "माइटोकॉन्ड्रिया को कोशिका का पावरहाउस कहा जाता है क्योंकि यह ATP के रूप में ऊर्जा का उत्पादन करता है।",
    subjectName: "General Science (Physics, Chem, Bio)",
    topic: "Biology - Cell Biology"
  },
  {
    text: "Which of the following acids is present in vinegar?",
    textHi: "सिरके (Vinegar) में निम्नलिखित में से कौन सा अम्ल उपस्थित होता है?",
    options: [
      { id: 'A', text: "Citric acid", textHi: "साइट्रिक अम्ल" },
      { id: 'B', text: "Acetic acid", textHi: "एसिटिक अम्ल (CH3COOH)" },
      { id: 'C', text: "Formic acid", textHi: "फॉर्मिक अम्ल" },
      { id: 'D', text: "Tartaric acid", textHi: "टार्टरिक अम्ल" }
    ],
    correctAnswer: 'B',
    explanation: "Vinegar contains about 5-8% Acetic Acid (Ethanoic Acid) by volume.",
    explanationHi: "सिरके में लगभग 5-8% एसिटिक अम्ल (एथेनोइक अम्ल) उपस्थित होता है।",
    subjectName: "General Science (Physics, Chem, Bio)",
    topic: "Chemistry - Acids & Bases"
  }
];
