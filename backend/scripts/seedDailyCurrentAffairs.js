import mongoose from 'mongoose';
import { CurrentAffair } from '../models/CurrentAffair.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

const sampleCA = [
  {
    title: 'RBI Keeps Repo Rate Unchanged at 6.50% for 9th Consecutive MPC Meeting',
    titleHi: 'आरबीआई ने लगातार 9वीं एमपीसी बैठक में रेपो दर को 6.50% पर अपरिवर्तित रखा',
    category: 'Economy & Banking',
    summary: 'The Reserve Bank of India (RBI) Monetary Policy Committee (MPC) decided by a 4:2 majority to keep the policy repo rate unchanged at 6.50% to align inflation with the 4% target while supporting economic growth.',
    summaryHi: 'भारतीय रिजर्व बैंक की मौद्रिक नीति समिति ने आर्थिक विकास का समर्थन करते हुए मुद्रास्फीति को 4% के लक्ष्य के अनुरूप बनाए रखने के लिए नीतिगत रेपो दर को 6.50% पर अपरिवर्तित रखने का निर्णय लिया है।',
    keyTakeaways: [
      'Repo Rate currently stands at 6.50%',
      'Standing Deposit Facility (SDF) rate remains at 6.25%',
      'Marginal Standing Facility (MSF) rate and Bank Rate at 6.75%',
      'Real GDP growth for FY26 is projected at 7.2%'
    ],
    keyTakeawaysHi: [
      'वर्तमान में रेपो दर 6.50% है',
      'एसडीएफ दर 6.25% पर बरकरार',
      'एमएसएफ और बैंक दर 6.75% पर',
      'वित्त वर्ष 2026 के लिए वास्तविक जीडीपी वृद्धि 7.2% अनुमानित'
    ],
    tags: ['RBI', 'Economy', 'Banking', 'MPC'],
    date: new Date()
  },
  {
    title: 'India & France Successfully Conclude Joint Naval Exercise "VARUNA-2026" in Arabian Sea',
    titleHi: 'भारत और फ्रांस ने अरब सागर में संयुक्त नौसेना अभ्यास "वरुण-2026" सफलतापूर्वक संपन्न किया',
    category: 'Defense & Security',
    summary: 'The 24th edition of the Indo-French bilateral naval exercise "Varuna" concluded in the Arabian Sea, featuring guided missile destroyers, submarines, and maritime patrol aircraft demonstrating advanced tactical interoperability.',
    summaryHi: 'भारत-फ्रांस द्विपक्षीय नौसैनिक अभ्यास "वरुण" का 24वां संस्करण अरब सागर में संपन्न हुआ, जिसमें उन्नत सामरिक क्षमताओं का प्रदर्शन किया गया।',
    keyTakeaways: [
      'Exercise Name: VARUNA (24th Edition)',
      'Participating Nations: Indian Navy & French Navy',
      'Location: Arabian Sea',
      'Indian Flagship: INS Vikrant & INS Chennai'
    ],
    keyTakeawaysHi: [
      'अभ्यास का नाम: वरुण (24वां संस्करण)',
      'प्रतिभागी देश: भारतीय नौसेना और फ्रांसीसी नौसेना',
      'स्थान: अरब सागर'
    ],
    tags: ['Defense', 'Naval Exercise', 'Varuna', 'France'],
    date: new Date()
  },
  {
    title: 'ISRO Unveils Next-Generation "NGLV" Rocket Architecture for Bharatiya Antariksh Station',
    titleHi: 'इसरो ने भारतीय अंतरिक्ष स्टेशन के लिए अगली पीढ़ी के "NGLV" रॉकेट की रूपरेखा का अनावरण किया',
    category: 'Science & Tech',
    summary: 'The Indian Space Research Organisation (ISRO) has formalized design parameters for the Next Generation Launch Vehicle (NGLV) "Soorya", capable of delivering up to 30 tonnes to Low Earth Orbit (LEO).',
    summaryHi: 'भारतीय अंतरिक्ष अनुसंधान संगठन (इसरो) ने अगली पीढ़ी के प्रक्षेपण यान (NGLV) "सूर्य" के डिजाइन मानकों को औपचारिक रूप दिया है।',
    keyTakeaways: [
      'Launch Vehicle Name: NGLV (Soorya)',
      'Payload Capacity: 30 Tonnes to LEO',
      'Propulsion: Semi-cryogenic (Methane/Kerosene + LOX)',
      'Primary Mission: Bharatiya Antariksh Station & Lunar Landing by 2040'
    ],
    keyTakeawaysHi: [
      'प्रक्षेपण यान: एनजीएलवी (सूर्य)',
      'पेलोड क्षमता: 30 टन',
      'उद्देश्य: भारतीय अंतरिक्ष स्टेशन और चंद्र मिशन'
    ],
    tags: ['ISRO', 'NGLV', 'Space', 'Science'],
    date: new Date()
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const ca of sampleCA) {
      await CurrentAffair.findOneAndUpdate(
        { title: ca.title },
        ca,
        { upsert: true, new: true }
      );
    }

    console.log('✅ Daily Current Affairs seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

seed();
