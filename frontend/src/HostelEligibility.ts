export type EligibilityInput = {
  uniId: string;
  district: string;
  distanceKm: number;
  annualIncome: number;
  familyMembers: number;
  hasSiblingInUni: boolean;
  hasMedicalCondition: boolean;
};

export type EligibilityResult = {
  score: number; // 0 to 100
  level: "High" | "Moderate" | "Low" | "Very Limited";
  badgeColor: "green" | "amber" | "red";
  reasons: string[];
  hasEnoughData: boolean;
};

const UNI_CAPACITY_FACTOR: Record<string, { factor: number; note: string }> = {
  uoc: {
    factor: 0.78,
    note: "UoC is not fully residential and has very limited hostel slots.",
  },
  uom: {
    factor: 0.92,
    note: "UoM prioritizes first-year and final-year undergraduates.",
  },
  sjp: {
    factor: 0.90,
    note: "USJ weighs distance, Grama Niladhari residence proof, and income.",
  },
  pdn: {
    factor: 1.0,
    note: "UoP has 23 halls and allocates primarily based on distance from home.",
  },
};

export function calculateHostelPossibility(input: EligibilityInput): EligibilityResult {
  const {
    uniId,
    distanceKm,
    annualIncome,
    familyMembers,
    hasSiblingInUni,
    hasMedicalCondition,
  } = input;

  if (distanceKm <= 0 && annualIncome <= 0 && !hasMedicalCondition) {
    return {
      score: 0,
      level: "Low",
      badgeColor: "amber",
      reasons: ["Enter your distance from home or annual household income to estimate your chances."],
      hasEnoughData: false,
    };
  }
  
  let rawPoints = 0;
  const reasons: string[] = [];

  if (distanceKm > 0) {
    if (distanceKm >= 120) {
      rawPoints += 45;
      reasons.push(`Long commute (${distanceKm} km) gives strong distance priority.`);
    } else if (distanceKm >= 60) {
      rawPoints += 35;
      reasons.push(`Moderate-to-long distance (${distanceKm} km) adds solid priority.`);
    } else if (distanceKm >= 30) {
      rawPoints += 22;
      reasons.push(`Medium distance (${distanceKm} km) gives partial distance points.`);
    } else if (distanceKm >= 15) {
      rawPoints += 10;
      reasons.push(`Short distance (${distanceKm} km) lowers priority unless income/medical needs apply.`);
    } else {
      rawPoints += 2;
      reasons.push(`Very close to campus (${distanceKm} km) — daily commuting is usually expected.`);
    }
  }

  if (annualIncome > 0) {
    const members = Math.max(1, familyMembers || 1);
    const perCapitaMonthly = annualIncome / 12 / members;

    if (annualIncome <= 300000 || perCapitaMonthly <= 8000) {
      rawPoints += 35;
      reasons.push("Low household income qualifies for high financial-need priority.");
    } else if (annualIncome <= 600000 || perCapitaMonthly <= 15000) {
      rawPoints += 25;
      reasons.push("Moderate-low household income adds meaningful financial priority.");
    } else if (annualIncome <= 1000000) {
      rawPoints += 12;
      reasons.push("Middle household income gives moderate financial weight.");
    } else {
      rawPoints += 4;
      reasons.push("Higher reported annual income reduces financial-need priority.");
    }
  }

  if (familyMembers >= 5) {
    rawPoints += 5;
    reasons.push(`Larger household (${familyMembers} members) slightly increases need score.`);
  } else if (familyMembers === 4) {
    rawPoints += 2;
  }

  // 4. Special Circumstances (Max 15 points)
  if (hasSiblingInUni) {
    rawPoints += 7;
    reasons.push("Having a sibling at another state university adds extra consideration (proof required).");
  }

  if (hasMedicalCondition) {
    rawPoints += 8;
    reasons.push("Medical condition adds priority (official medical certificate required).");
  }

  const uniMeta = UNI_CAPACITY_FACTOR[uniId] ?? { factor: 0.9, note: "" };
  if (uniMeta.note) {
    reasons.push(uniMeta.note);
  }

  const adjustedScore = Math.min(98, Math.max(5, Math.round(rawPoints * uniMeta.factor)));

  let level: EligibilityResult["level"] = "Low";
  let badgeColor: EligibilityResult["badgeColor"] = "red";

  if (adjustedScore >= 72) {
    level = "High";
    badgeColor = "green";
  } else if (adjustedScore >= 48) {
    level = "Moderate";
    badgeColor = "amber";
  } else if (adjustedScore >= 28) {
    level = "Low";
    badgeColor = "red";
  } else {
    level = "Very Limited";
    badgeColor = "red";
  }

  return {
    score: adjustedScore,
    level,
    badgeColor,
    reasons,
    hasEnoughData: true,
  };
}

