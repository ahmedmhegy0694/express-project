// Calorie & weight-loss science helpers.
// Everything internal is metric: weight in kg, height in cm.

// Roughly 7700 kcal of energy ≈ 1 kg of body fat (3500 kcal ≈ 1 lb).
export const KCAL_PER_KG = 7700;

// Activity multipliers applied to BMR to estimate maintenance (TDEE).
export const ACTIVITY_FACTORS = {
  sedentary: 1.2, // little or no exercise
  light: 1.375, // light exercise 1-3 days/week
  moderate: 1.55, // moderate exercise 3-5 days/week
  active: 1.725, // hard exercise 6-7 days/week
  very_active: 1.9, // very hard exercise / physical job
};

// Mifflin-St Jeor equation for Basal Metabolic Rate.
export function calcBMR({ sex, age, weightKg, heightCm }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

// Total Daily Energy Expenditure = the user's maintenance calories.
export function calcMaintenance({ sex, age, weightKg, heightCm, activityLevel }) {
  const bmr = calcBMR({ sex, age, weightKg, heightCm });
  const factor = ACTIVITY_FACTORS[activityLevel] ?? ACTIVITY_FACTORS.sedentary;
  return { bmr: Math.round(bmr), maintenance: Math.round(bmr * factor) };
}

// Whole, validated profile derived from raw answers.
export function buildProfile(input) {
  const { bmr, maintenance } = calcMaintenance(input);
  const totalToLoseKg = Math.max(0, input.weightKg - input.goalWeightKg);
  const totalKcalToBurn = totalToLoseKg * KCAL_PER_KG;

  const start = new Date(input.startDate);
  const target = new Date(input.targetDate);
  const durationDays = Math.max(
    1,
    Math.round((target - start) / (1000 * 60 * 60 * 24))
  );

  // The average daily deficit required to hit the goal on time.
  const requiredDailyDeficit = Math.round(totalKcalToBurn / durationDays);

  return {
    bmr,
    maintenance,
    totalToLoseKg: round1(totalToLoseKg),
    durationDays,
    requiredDailyDeficit,
  };
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}
