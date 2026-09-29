import { Plan } from '../models/Plan.js';

export async function seedPlans() {
  try {
    const existingCount = await Plan.countDocuments();
    if (existingCount > 0) {
      // Ensure all plans are activated and updated with authentic descriptions
      await Plan.updateMany({}, { $set: { isActive: true } });
      await Plan.updateMany(
        { features: { $regex: /TCS/i } },
        { 
          $set: { 
            features: [
              'Everything in Starter Monthly Pass',
              'Sunday National Mega Mock Live Halls',
              'Dual Language Switcher (हिन्दी / English)',
              'Official Standard Sectional Timing Mode',
              'High-Yield Short Notes & Formula Capsules',
              'Priority Academic Doubt Support Desk'
            ]
          } 
        }
      );
      console.log('✅ Activated and verified all official subscription plans in MongoDB Atlas!');
      return;
    }

    const defaultPlans = [
      {
        name: 'Starter Monthly Pass',
        slug: 'starter-monthly-pass-49',
        description: 'Perfect for upcoming recruitment exam revision & 30-day speed drilling',
        price: 49,
        originalPrice: 199,
        durationDays: 30,
        durationLabel: '1 Month (30 Days)',
        badge: 'Starter',
        features: [
          'All Official Full-Length CBT Mock Tests',
          'Instant All-India Percentile & Scorecards',
          'Detailed Bilingual Step-by-Step Solutions',
          'AI Mistake Notebook & Weak Topic Drills',
          'Live Mega National Arena Tests Access'
        ],
        isPopular: false,
        isActive: true,
        order: 1
      },
      {
        name: 'Super Saver 6-Month Pass',
        slug: 'super-saver-6-month-pass-79',
        description: 'Most popular 180-day choice for multi-exam aspirants targeting State + Central competitive exams.',
        price: 79,
        originalPrice: 349,
        durationDays: 180,
        durationLabel: '6 Months (180 Days)',
        badge: 'Most Popular ⭐',
        features: [
          'Everything in Starter Monthly Pass',
          'Sunday National Mega Mock Live Halls',
          'Dual Language Switcher (हिन्दी / English)',
          'Official Standard Sectional Timing Mode',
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
        description: 'Complete 365-day unmetered access to all 23+ government exam series and upcoming tests.',
        price: 99,
        originalPrice: 599,
        durationDays: 365,
        durationLabel: '1 Year (365 Days)',
        badge: 'Best Value 💎',
        features: [
          'Everything in 6-Month Super Saver Pass',
          'Full 1-Year Access to All CBT Mocks',
          'All Future State PSC & Central Exam Series',
          'Previous 10 Years Solved Papers with Step Solutions',
          'VIP Verified Aspirant Golden Badge on Leaderboard',
          'Topper Pace Analytics Matrix Benchmark'
        ],
        isPopular: false,
        isActive: true,
        order: 3
      }
    ];

    await Plan.insertMany(defaultPlans);
    console.log(`✅ Seeded ${defaultPlans.length} official subscription plans into MongoDB!`);
  } catch (err) {
    console.error('seedPlans Error:', err);
  }
}
