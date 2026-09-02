import mongoose from 'mongoose';
import { Plan } from '../models/Plan.js';
import { Coupon } from '../models/Coupon.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

const defaultPlans = [
  {
    name: 'Starter Monthly Pass',
    slug: 'starter-monthly-pass-49',
    description: 'Perfect for upcoming state exam revision & 30-day speed drilling',
    price: 49,
    originalPrice: 199,
    durationDays: 30,
    durationLabel: '1 Month (30 Days)',
    badge: 'Starter',
    features: [
      'Unlimited Access to 150+ Full Mock Tests',
      'Instant AI Performance & Weakness Radar',
      'Daily 10-Min Speed Quiz & Current Affairs',
      'Mistake Vault & 1-Click Re-attempt Drill',
      'All India & State Rank Percentile'
    ],
    isPopular: false,
    isActive: true,
    order: 1
  },
  {
    name: 'Super Saver 6-Month Pass',
    slug: 'super-saver-6-month-pass-79',
    description: 'Most popular choice for multi-exam aspirants (SSC, Banking, Railway)',
    price: 79,
    originalPrice: 349,
    durationDays: 180,
    durationLabel: '6 Months (180 Days)',
    badge: 'Most Popular',
    features: [
      'Everything in Starter Monthly Pass',
      'Sunday National Mega Mock Live Halls',
      'Dual Language Switcher (हिन्दी / English)',
      'TCS Standard Sectional Timing Mode',
      'High-Yield Short Notes & Formula Capsules',
      'Priority Academic Doubt Support Desk'
    ],
    isPopular: true,
    isActive: true,
    order: 2
  },
  {
    name: 'Annual All-Access Pass Pro',
    slug: 'annual-all-access-pass-pro-99',
    description: 'Complete 365-day unmetered access to all government exam series',
    price: 99,
    originalPrice: 599,
    durationDays: 365,
    durationLabel: '1 Year (365 Days)',
    badge: 'Best Value',
    features: [
      'Everything in 6-Month Super Saver Pass',
      'Full 1-Year Unmetered Access to 500+ Mocks',
      'All Future State PSC & Central Exam Series',
      'Previous 10 Years Solved Papers with Video-ready Explanations',
      'VIP Verified Aspirant Golden Badge on Leaderboard',
      'Topper Pace Analytics Matrix Benchmark'
    ],
    isPopular: false,
    isActive: true,
    order: 3
  }
];

const defaultCoupons = [
  {
    code: 'FIRSTPASS',
    description: 'Get Flat ₹15 OFF on your first Pass',
    discountType: 'flat',
    discountValue: 15,
    minOrderAmount: 49,
    maxUses: 5000,
    isActive: true
  },
  {
    code: 'DIWALI50',
    description: 'Festive Special 50% Discount on Annual Pass',
    discountType: 'percentage',
    discountValue: 50,
    minOrderAmount: 79,
    maxDiscountAmount: 50,
    maxUses: 10000,
    isActive: true
  },
  {
    code: 'AIR1',
    description: 'Special Aspirant 20% OFF discount',
    discountType: 'percentage',
    discountValue: 20,
    minOrderAmount: 49,
    maxUses: 10000,
    isActive: true
  }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const p of defaultPlans) {
      await Plan.findOneAndUpdate(
        { slug: p.slug },
        p,
        { upsert: true, new: true }
      );
    }
    console.log('✅ Subscription Plans seeded successfully (₹49 - ₹99)!');

    for (const c of defaultCoupons) {
      await Coupon.findOneAndUpdate(
        { code: c.code },
        c,
        { upsert: true, new: true }
      );
    }
    console.log('✅ Promo Coupons seeded successfully!');

    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

seed();
