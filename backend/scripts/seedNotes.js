import mongoose from 'mongoose';
import { Note } from '../models/Note.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

const sampleNotes = [
  {
    title: 'Quantitative Aptitude: Essential Percentage & Profit-Loss Cheat Sheet',
    slug: 'quant-percentage-profit-loss-cheat-sheet',
    subject: 'Quantitative Aptitude',
    readTimeMinutes: 6,
    content: `# Percentage & Profit-Loss Golden Formulas

## 1. Fraction to Percentage Multipliers
* 1/2 = 50%
* 1/3 = 33.33%
* 1/4 = 25%
* 1/5 = 20%
* 1/6 = 16.66%
* 1/7 = 14.28%
* 1/8 = 12.50%
* 1/9 = 11.11%
* 1/12 = 8.33%

## 2. Successive Percentage Change Formula
* Net Change = a + b + (ab / 100)%

## 3. Product Constancy (Expenditure Constant)
* If price increases by R%, consumption must decrease by:
  **Reduction % = [R / (100 + R)] × 100**

## 4. Marked Price & Discount Relation
* MP / CP = (100 + Profit%) / (100 - Discount%)`,
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    status: 'published'
  },
  {
    title: 'Reasoning: Syllogism Rules & Complementary Pairs Masterclass',
    slug: 'reasoning-syllogism-rules-masterclass',
    subject: 'Reasoning Ability',
    readTimeMinutes: 5,
    content: `# 100% Accurate Syllogism Decision Rules

## 1. Universal Rules
* All + All => All
* All + No => No
* Some + All => Some
* Some + No => Some NOT
* No + All => Some NOT (Reversed)

## 2. Complementary Pairs for "Either - Or"
Both conclusions must be false independently with same subject and predicate:
1. **Some + No** (e.g. Some A are B + No A is B)
2. **All + Some NOT** (e.g. All A are B + Some A are not B)

> Note: "Some + Some NOT" and "All + No" do NOT form valid Either-Or pairs in Banking/SSC standard syllabus.`,
    pdfUrl: '',
    status: 'published'
  },
  {
    title: 'Indian Polity: Key Articles of Indian Constitution & Fundamental Rights',
    slug: 'indian-polity-key-articles-constitution',
    subject: 'General Awareness',
    readTimeMinutes: 7,
    content: `# Important Articles of Indian Constitution

## Part III: Fundamental Rights (Articles 12-35)
* **Article 14**: Equality before law
* **Article 17**: Abolition of Untouchability
* **Article 19**: Protection of 6 Freedoms (Speech, Assembly, Association, Movement, Residence, Profession)
* **Article 21**: Right to Life and Personal Liberty
* **Article 21A**: Right to Free and Compulsory Education (86th Amendment)
* **Article 32**: Constitutional Remedies (Heart & Soul of Constitution - Dr. B.R. Ambedkar)

## Writs under Article 32 & 226
1. Habeas Corpus
2. Mandamus
3. Prohibition
4. Certiorari
5. Quo-Warranto`,
    pdfUrl: '',
    status: 'published'
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const n of sampleNotes) {
      await Note.findOneAndUpdate(
        { title: n.title },
        n,
        { upsert: true, new: true }
      );
    }

    console.log('✅ Notes seeded successfully into MongoDB Atlas!');
    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

seed();
