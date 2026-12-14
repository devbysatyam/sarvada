// ============================================================
// Sarvada Modern Secondary School — Official Admission Knowledge Base
// Based on Directorate of Education (DOE) Delhi Guidelines & School Rules
// ============================================================

export interface GradeAgeCriteria {
  key?: string;
  grade: string;
  shortLabel?: string;
  minAgeYears: number;
  maxAgeYears?: number;
  birthYearBand?: string;
  dobWindow?: string;
  wing?: "pre-primary" | "primary" | "middle-senior";
  label: string;
  notes?: string;
}

/**
 * Official 2027-28 Age & Year Eligibility Chart (as on 31st March 2027)
 * Covers P/W (2+, 2024-25) through Class 10th (15+, 2011-12).
 */
export const AGE_ELIGIBILITY_CHART_2027_28: GradeAgeCriteria[] = [
  {
    key: "playway",
    grade: "Play Way (P/W)",
    shortLabel: "P/W",
    minAgeYears: 2,
    maxAgeYears: 3,
    birthYearBand: "2024-25",
    dobWindow: "01/04/2024 – 31/03/2025",
    wing: "pre-primary",
    label: "2+ years as of 31st March",
    notes: "Child must have completed 2 years and be under 3 years as on 31st March 2027 (Born 01/04/2024 to 31/03/2025).",
  },
  {
    key: "nursery",
    grade: "Nursery",
    shortLabel: "Nur",
    minAgeYears: 3,
    maxAgeYears: 4,
    birthYearBand: "2023-24",
    dobWindow: "01/04/2023 – 31/03/2024",
    wing: "pre-primary",
    label: "3+ years as of 31st March",
    notes: "Child must have completed 3 years and be under 4 years as on 31st March 2027 (Born 01/04/2023 to 31/03/2024).",
  },
  {
    key: "lkg",
    grade: "LKG",
    shortLabel: "LKG",
    minAgeYears: 4,
    maxAgeYears: 5,
    birthYearBand: "2022-23",
    dobWindow: "01/04/2022 – 31/03/2023",
    wing: "pre-primary",
    label: "4+ years as of 31st March",
    notes: "Child must have completed 4 years and be under 5 years as on 31st March 2027 (Born 01/04/2022 to 31/03/2023).",
  },
  {
    key: "ukg",
    grade: "UKG",
    shortLabel: "UKG",
    minAgeYears: 5,
    maxAgeYears: 6,
    birthYearBand: "2021-22",
    dobWindow: "01/04/2021 – 31/03/2022",
    wing: "pre-primary",
    label: "5+ years as of 31st March",
    notes: "Child must have completed 5 years and be under 6 years as on 31st March 2027 (Born 01/04/2021 to 31/03/2022).",
  },
  {
    key: "class-1",
    grade: "Class 1st",
    shortLabel: "1st",
    minAgeYears: 6,
    maxAgeYears: 7,
    birthYearBand: "2020-21",
    dobWindow: "01/04/2020 – 31/03/2021",
    wing: "primary",
    label: "6+ years as of 31st March",
    notes: "Child must have completed 6 years and be under 7 years as on 31st March 2027 (Born 01/04/2020 to 31/03/2021).",
  },
  {
    key: "class-2",
    grade: "Class 2nd",
    shortLabel: "2nd",
    minAgeYears: 7,
    maxAgeYears: 8,
    birthYearBand: "2019-20",
    dobWindow: "01/04/2019 – 31/03/2020",
    wing: "primary",
    label: "7+ years as of 31st March",
    notes: "7+ years (Born 01/04/2019 to 31/03/2020) plus previous class promotion/TC.",
  },
  {
    key: "class-3",
    grade: "Class 3rd",
    shortLabel: "3rd",
    minAgeYears: 8,
    maxAgeYears: 9,
    birthYearBand: "2018-19",
    dobWindow: "01/04/2018 – 31/03/2019",
    wing: "primary",
    label: "8+ years as of 31st March",
  },
  {
    key: "class-4",
    grade: "Class 4th",
    shortLabel: "4th",
    minAgeYears: 9,
    maxAgeYears: 10,
    birthYearBand: "2017-18",
    dobWindow: "01/04/2017 – 31/03/2018",
    wing: "primary",
    label: "9+ years as of 31st March",
  },
  {
    key: "class-5",
    grade: "Class 5th",
    shortLabel: "5th",
    minAgeYears: 10,
    maxAgeYears: 11,
    birthYearBand: "2016-17",
    dobWindow: "01/04/2016 – 31/03/2017",
    wing: "primary",
    label: "10+ years as of 31st March",
  },
  {
    key: "class-6",
    grade: "Class 6th",
    shortLabel: "6th",
    minAgeYears: 11,
    maxAgeYears: 12,
    birthYearBand: "2015-16",
    dobWindow: "01/04/2015 – 31/03/2016",
    wing: "middle-senior",
    label: "11+ years as of 31st March",
  },
  {
    key: "class-7",
    grade: "Class 7th",
    shortLabel: "7th",
    minAgeYears: 12,
    maxAgeYears: 13,
    birthYearBand: "2014-15",
    dobWindow: "01/04/2014 – 31/03/2015",
    wing: "middle-senior",
    label: "12+ years as of 31st March",
  },
  {
    key: "class-8",
    grade: "Class 8th",
    shortLabel: "8th",
    minAgeYears: 13,
    maxAgeYears: 14,
    birthYearBand: "2013-14",
    dobWindow: "01/04/2013 – 31/03/2014",
    wing: "middle-senior",
    label: "13+ years as of 31st March",
  },
  {
    key: "class-9",
    grade: "Class 9th",
    shortLabel: "9th",
    minAgeYears: 14,
    maxAgeYears: 15,
    birthYearBand: "2012-13",
    dobWindow: "01/04/2012 – 31/03/2013",
    wing: "middle-senior",
    label: "14+ years as of 31st March",
  },
  {
    key: "class-10",
    grade: "Class 10th",
    shortLabel: "10th",
    minAgeYears: 15,
    maxAgeYears: 16,
    birthYearBand: "2011-12",
    dobWindow: "01/04/2011 – 31/03/2012",
    wing: "middle-senior",
    label: "15+ years as of 31st March",
  },
];

export const DOE_AGE_CRITERIA: Record<string, GradeAgeCriteria> = Object.fromEntries(
  AGE_ELIGIBILITY_CHART_2027_28.map((row) => [row.key!, row])
);

export interface AgeEligibilityEvaluation {
  eligible: boolean;
  grade: string;
  sessionYear: number;
  asOnDate: string;
  calculatedAge: {
    years: number;
    months: number;
    days: number;
    formatted: string;
  };
  requiredCriteria: string;
  expectedBirthYearBand?: string;
  suggestedClass?: string;
  suggestedShortLabel?: string;
  suggestedBirthYearBand?: string;
  suggestedDobWindow?: string;
  status:
    | "ELIGIBLE"
    | "UNDERAGE"
    | "OVERAGE"
    | "TOO_YOUNG"
    | "ABOVE_CHART"
    | "SUGGESTED_ONLY"
    | "INVALID_DOB";
  message: string;
  suggestion?: string;
  checkAndBalanceNote?: string;
}

const MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function expandTwoDigitYear(yy: number): number {
  return yy <= 35 ? 2000 + yy : 1900 + yy;
}

function buildValidatedDate(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1995 || year > 2035) {
    return null;
  }
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
    return null;
  }
  return dt;
}

/**
 * Parses DOB strings across YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY,
 * 2-digit year DD-MM-YY / DD/MM/YY / DD.MM.YY, and month-name dates ("15 May 2022", "15 May 22").
 */
export function parseFlexibleDob(dobString: string): Date | null {
  const trimmed = (dobString || "").trim();
  if (!trimmed) return null;

  // 1. ISO-style YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
  const ymd = trimmed.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (ymd) {
    return buildValidatedDate(
      parseInt(ymd[1], 10),
      parseInt(ymd[2], 10),
      parseInt(ymd[3], 10)
    );
  }

  // 2. Indian DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY or DD-MM-YY / DD/MM/YY / DD.MM.YY
  const dmy = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/);
  if (dmy) {
    const rawYear = parseInt(dmy[3], 10);
    const fullYear = dmy[3].length === 2 ? expandTwoDigitYear(rawYear) : rawYear;
    return buildValidatedDate(
      fullYear,
      parseInt(dmy[2], 10),
      parseInt(dmy[1], 10)
    );
  }

  // 3. Text month: "15 May 2022", "15th May 22", "15-May-2022", "May 15, 2022"
  const dayMonthYear = trimmed.match(
    /^(\d{1,2})(?:st|nd|rd|th)?[\s,-]+([a-z]{3,9})[\s,-]+(\d{2}|\d{4})$/i
  );
  if (dayMonthYear) {
    const month = MONTH_MAP[dayMonthYear[2].toLowerCase()];
    if (month) {
      const rawYear = parseInt(dayMonthYear[3], 10);
      const fullYear = dayMonthYear[3].length === 2 ? expandTwoDigitYear(rawYear) : rawYear;
      return buildValidatedDate(fullYear, month, parseInt(dayMonthYear[1], 10));
    }
  }

  const monthDayYear = trimmed.match(
    /^([a-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?(?:,|\s)+(\d{2}|\d{4})$/i
  );
  if (monthDayYear) {
    const month = MONTH_MAP[monthDayYear[1].toLowerCase()];
    if (month) {
      const rawYear = parseInt(monthDayYear[3], 10);
      const fullYear = monthDayYear[3].length === 2 ? expandTwoDigitYear(rawYear) : rawYear;
      return buildValidatedDate(fullYear, month, parseInt(monthDayYear[2], 10));
    }
  }

  return null;
}

/**
 * Extracts and normalizes the first valid calendar DOB anywhere inside free text
 * to ISO YYYY-MM-DD (supporting DD-MM-YY, DD/MM/YY, DD.MM.YY, DD-MM-YYYY, YYYY-MM-DD, and text months).
 */
export function extractDobFromText(text: string): string | undefined {
  if (!text) return undefined;

  const candidates: string[] = [];
  const patterns = [
    /\b\d{4}[./-]\d{1,2}[./-]\d{1,2}\b/g,
    /\b\d{1,2}[./-]\d{1,2}[./-](?:\d{4}|\d{2})\b/g,
    /\b\d{1,2}(?:st|nd|rd|th)?[\s,-]+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,-]+(?:\d{4}|\d{2})\b/gi,
    /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,|\s)+(?:\d{4}|\d{2})\b/gi,
  ];

  for (const rx of patterns) {
    const matches = text.match(rx);
    if (matches) candidates.push(...matches);
  }

  for (const raw of candidates) {
    const dt = parseFlexibleDob(raw);
    if (dt) {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, "0");
      const d = String(dt.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }

  return undefined;
}

/**
 * Detects date-shaped tokens (e.g. "12-12-1212", "31/02/2023", "99-99-22") that fail
 * calendar/range validation so the agent can report a clear invalid-DOB message
 * instead of silently ignoring the input or falling back to a default greeting.
 */
export function detectInvalidDateAttempt(text: string): string | null {
  if (!text) return null;
  const dateLike = text.match(/\b\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\b/);
  if (!dateLike) return null;
  if (extractDobFromText(dateLike[0])) return null;
  return dateLike[0];
}

/**
 * Returns formatted 2027-28 Age & Birth-Year Criteria text for a specific class or full chart.
 */
export function formatAgeCriteriaOverview(
  gradeInput: string = "",
  langMode: boolean | "en" | "hi" | "hinglish" = false
): string {
  const mode =
    typeof langMode === "boolean" ? (langMode ? "hi" : "en") : langMode;
  const key = normalizeGradeKey(gradeInput);
  const specific = key ? DOE_AGE_CRITERIA[key] : undefined;

  if (specific) {
    if (mode === "hi") {
      return (
        `📅 **${specific.grade} — आयु मानदंड (सत्र 2027-28 · 31 मार्च 2027 तक):**\n\n` +
        `• **न्यूनतम आयु:** ${specific.minAgeYears}+ वर्ष (31 मार्च 2027 को)\n` +
        `• **जन्म वर्ष (Birth Year Band):** ${specific.birthYearBand}\n` +
        `• **अनुमत जन्मतिथि सीमा:** **${specific.dobWindow}**\n` +
        (specific.notes ? `• **विशेष नियम:** ${specific.notes}\n` : "") +
        `\nयदि आप बच्चे की सटीक आयु और सही कक्षा की जांच करना चाहते हैं, तो कृपया बच्चे की **जन्मतिथि (DD-MM-YY या DD-MM-YYYY, जैसे 15-05-22)** लिखें — या आप दस्तावेज सूची भी देख सकते हैं।`
      );
    }

    if (mode === "hinglish") {
      return (
        `📅 **${specific.grade} — Age Criteria (Session 2027-28 · 31 March 2027 tak):**\n\n` +
        `• **Minimum Age:** ${specific.minAgeYears}+ years (31/03/2027 ko)\n` +
        `• **Birth Year Band:** ${specific.birthYearBand}\n` +
        `• **Eligible DOB Window:** **${specific.dobWindow}**\n` +
        (specific.notes ? `• **Note:** ${specific.notes}\n` : "") +
        `\nAgar aap bacche ki exact umr aur sahi class check karna chahte hain, toh kripya unki **Date of Birth** (\`15-05-22\` ya \`15-05-2022\`) bhejein!`
      );
    }

    return (
      `📅 **${specific.grade} — Official Age Criteria (Session 2027-28 · As on 31st March 2027):**\n\n` +
      `• **Required Age:** ${specific.minAgeYears}+ years (and under ${specific.maxAgeYears ?? specific.minAgeYears + 1} years as on 31/03/2027)\n` +
      `• **Birth Year Band:** ${specific.birthYearBand}\n` +
      `• **Eligible DOB Window:** **${specific.dobWindow}**\n` +
      (specific.notes ? `• **Note:** ${specific.notes}\n` : "") +
      `\nShare your child's **Date of Birth** (in any format like \`15-05-22\` or \`15-05-2022\`) for exact eligibility & class confirmation, or let me know if you'd like to view required documents or register.`
    );
  }

  if (mode === "hi") {
    const lines = AGE_ELIGIBILITY_CHART_2027_28.map(
      (r) => `• **${r.grade}:** ${r.minAgeYears}+ वर्ष (${r.dobWindow})`
    ).join("\n");
    return (
      `📅 **सर्वदा मॉडर्न सेकेंडरी स्कूल — आयु मानदंड चार्ट (सत्र 2027-28 · 31 मार्च 2027 तक):**\n\n` +
      `${lines}\n\n` +
      `सटीक पात्रता और सुझाई गई कक्षा जानने के लिए बच्चे की **जन्मतिथि (जैसे \`15-05-22\` या \`15-05-2022\`)** भेजें, या अपनी इच्छित **कक्षा** बताएं!`
    );
  }

  if (mode === "hinglish") {
    const lines = AGE_ELIGIBILITY_CHART_2027_28.map(
      (r) => `| **${r.shortLabel || r.grade}** | ${r.minAgeYears}+ yrs | ${r.birthYearBand} | ${r.dobWindow} |`
    ).join("\n");
    return (
      `📅 **Sarvada Modern Secondary School — 2027-28 Age Criteria (31st March 2027 tak):**\n\n` +
      `| Class | Min Age | Birth Year | Eligible DOB Window |\n` +
      `| :--- | :--- | :--- | :--- |\n` +
      `${lines}\n\n` +
      `Bacche ki exact umr aur sahi suggested class check karne ke liye unki **Date of Birth** (\`15-05-22\` ya \`15-05-2022\`) bhejein!`
    );
  }

  const lines = AGE_ELIGIBILITY_CHART_2027_28.map(
    (r) => `| **${r.shortLabel || r.grade}** | ${r.minAgeYears}+ yrs | ${r.birthYearBand} | ${r.dobWindow} |`
  ).join("\n");

  return (
    `📅 **Official 2027-28 Age Criteria (As on 31st March 2027):**\n\n` +
    `| Class | Min Age | Birth Year | Eligible DOB Window |\n` +
    `| :--- | :--- | :--- | :--- |\n` +
    `${lines}\n\n` +
    `Share your child's **Date of Birth** (e.g. \`15-05-22\` or \`15-05-2022\`) and I will calculate their exact age and suggest the right class immediately!`
  );
}

export function normalizeGradeKey(gradeInput: string): string {
  const clean = (gradeInput || "").toLowerCase().trim();
  if (!clean || clean === "auto") return "";
  if (/\bp\s*\/?\s*w\b|play\s*way|play\s*group|playgroup|प्लेवे/i.test(clean)) return "playway";
  if (/nur|pre-school|preschool|नर्सरी/i.test(clean)) return "nursery";
  if (/\blkg\b|l\.k\.g|lower\s*kg|एलकेजी/i.test(clean)) return "lkg";
  if (/\bukg\b|u\.k\.g|upper\s*kg|prep|यूकेजी/i.test(clean)) return "ukg";
  // Check 10 BEFORE 1 so "Class 10th" never matches "Class 1st"
  if (/\b10(?:th)?\b|tenth|दसवीं/i.test(clean)) return "class-10";
  for (let i = 9; i >= 2; i--) {
    const regex = new RegExp(`\\b${i}(?:nd|rd|th)?\\b`, "i");
    if (regex.test(clean)) return `class-${i}`;
  }
  if (/\b1(?:st)?\b|first/i.test(clean)) return "class-1";
  return "";
}

/**
 * Computes exact age on 31st March of `targetSessionYear` (default 2027 for Session 2027-28),
 * finds the matching class from the 2027-28 Age Chart (P/W 2+ through 10th 15+), and performs
 * checks and balances whether or not a target class was requested.
 */
export function evaluateAgeEligibility(
  dobString: string,
  gradeInput: string = "",
  targetSessionYear: number = 2027
): AgeEligibilityEvaluation {
  const birthDate = parseFlexibleDob(dobString);
  if (!birthDate) {
    return {
      eligible: false,
      grade: gradeInput || "Pending",
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years: 0, months: 0, days: 0, formatted: "Invalid DOB" },
      requiredCriteria: "Valid Date of Birth required (DD-MM-YYYY or YYYY-MM-DD)",
      status: "INVALID_DOB",
      message: "The provided date of birth is invalid. Please provide a valid calendar date (e.g. DD-MM-YYYY).",
    };
  }

  const cutoffDate = new Date(targetSessionYear, 2, 31); // 31st March of session start year
  if (birthDate > new Date() && birthDate > cutoffDate) {
    return {
      eligible: false,
      grade: gradeInput || "Pending",
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years: 0, months: 0, days: 0, formatted: "Future Date" },
      requiredCriteria: "Date of birth cannot be in the future",
      status: "INVALID_DOB",
      message: "The entered Date of Birth is in the future. Please verify and enter the child's actual birth date.",
    };
  }

  let years = cutoffDate.getFullYear() - birthDate.getFullYear();
  let months = cutoffDate.getMonth() - birthDate.getMonth();
  let days = cutoffDate.getDate() - birthDate.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(cutoffDate.getFullYear(), cutoffDate.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const formattedAge = `${years} years, ${months} months, ${days} days`;

  // Find age-matched class from the official 2027-28 Age Chart (integer years: [minAgeYears, maxAgeYears))
  const matchedBand = AGE_ELIGIBILITY_CHART_2027_28.find(
    (row) => years >= row.minAgeYears && years < (row.maxAgeYears ?? row.minAgeYears + 1)
  );

  const matchedKey = normalizeGradeKey(gradeInput);
  const requestedCriteria = matchedKey ? DOE_AGE_CRITERIA[matchedKey] : undefined;

  // Guard: Child under 2 years on 31st March 2027
  if (years < 2) {
    return {
      eligible: false,
      grade: requestedCriteria?.grade || gradeInput || "Play Way (P/W)",
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: "Minimum 2+ years as on 31st March 2027 (Born on or before 31/03/2025 for P/W)",
      status: "TOO_YOUNG",
      message: `As on 31st March ${targetSessionYear}, the child is ${formattedAge}, which is below the minimum 2+ years threshold for Play Way (P/W, born 01/04/2024 – 31/03/2025).`,
      suggestion: "No class in Session 2027-28 fits age under 2 years; child will become eligible for Play Way (P/W) in the next admission cycle.",
      checkAndBalanceNote: "Verified against DOE minimum age cut-off (31st March 2027).",
    };
  }

  // Guard: Child 16+ years on 31st March 2027
  if (!matchedBand && years >= 16) {
    return {
      eligible: false,
      grade: requestedCriteria?.grade || gradeInput || "Class 10th+",
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: "Age Chart covers P/W (2+, 2024-25) through Class 10th (15+, 2011-12)",
      status: "ABOVE_CHART",
      message: `As on 31st March ${targetSessionYear}, the student is ${formattedAge} (16+ years), which is above the Class 10th (15+, 2011-12) age band on the chart.`,
      suggestion: "Please contact the Admission Desk (+91 99994 39422) directly with previous marksheets/TC for Class 10th/Senior Secondary evaluation.",
      checkAndBalanceNote: "Students aged 16+ require direct academic verification with prior school TC and board records.",
    };
  }

  const suggestedInfo = matchedBand
    ? {
        suggestedClass: matchedBand.grade,
        suggestedShortLabel: matchedBand.shortLabel,
        suggestedBirthYearBand: matchedBand.birthYearBand,
        suggestedDobWindow: matchedBand.dobWindow,
      }
    : {};

  // Case A: Parent provided DOB without specifying a target grade -> Suggest the exact class!
  if (!requestedCriteria && matchedBand) {
    const isUpperGrade = matchedBand.minAgeYears >= 7;
    return {
      eligible: true,
      grade: matchedBand.grade,
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: `${matchedBand.minAgeYears}+ years (${matchedBand.birthYearBand}, DOB ${matchedBand.dobWindow})`,
      expectedBirthYearBand: matchedBand.birthYearBand,
      ...suggestedInfo,
      status: "SUGGESTED_ONLY",
      message: `Based on the child's age of ${formattedAge} as on 31st March ${targetSessionYear}, the recommended class is **${matchedBand.grade}** (${matchedBand.minAgeYears}+ yrs · Birth Year ${matchedBand.birthYearBand}).`,
      suggestion: `Suggested Class: ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, DOB ${matchedBand.dobWindow}).`,
      checkAndBalanceNote: isUpperGrade
        ? "Admission to Class 2nd–10th also requires Transfer Certificate (T.C.) and previous class passed marksheet."
        : "Strictly verified under 2027-28 age cut-off (31st March 2027).",
    };
  }

  // Fallback if unknown grade string was given
  if (!requestedCriteria) {
    return {
      eligible: Boolean(matchedBand),
      grade: matchedBand?.grade || gradeInput,
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: matchedBand
        ? `${matchedBand.minAgeYears}+ years (${matchedBand.birthYearBand})`
        : "Standard age progression",
      ...suggestedInfo,
      status: matchedBand ? "SUGGESTED_ONLY" : "ABOVE_CHART",
      message: matchedBand
        ? `As on 31st March ${targetSessionYear}, the child is ${formattedAge}. Suggested Class: ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, ${matchedBand.birthYearBand}).`
        : `As on 31st March ${targetSessionYear}, the student is ${formattedAge}. Please contact our admissions desk for evaluation.`,
      suggestion: matchedBand
        ? `Suggested Class: ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, ${matchedBand.birthYearBand}).`
        : undefined,
    };
  }

  // Case B: Specific grade requested — check exact 1-year band [minAgeYears, maxAgeYears)
  const reqMax = requestedCriteria.maxAgeYears ?? requestedCriteria.minAgeYears + 1;
  const isUpperRequested = requestedCriteria.minAgeYears >= 7;
  const bandLabel = `${requestedCriteria.minAgeYears}+ yrs (${requestedCriteria.birthYearBand}, DOB ${requestedCriteria.dobWindow})`;

  if (years < requestedCriteria.minAgeYears) {
    return {
      eligible: false,
      grade: requestedCriteria.grade,
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: bandLabel,
      expectedBirthYearBand: requestedCriteria.birthYearBand,
      ...suggestedInfo,
      status: "UNDERAGE",
      message: `Student is underage for ${requestedCriteria.grade}. Age as on 31st March ${targetSessionYear} is ${formattedAge}, whereas ${requestedCriteria.grade} requires ${bandLabel}.`,
      suggestion: matchedBand
        ? `Suggested Class based on age (${formattedAge}): ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, Birth Year ${matchedBand.birthYearBand}, DOB ${matchedBand.dobWindow}).`
        : undefined,
      checkAndBalanceNote: "Pre-primary through Class 1st age bounds are strictly enforced by DOE Delhi cut-off date.",
    };
  }

  if (years >= reqMax) {
    return {
      eligible: false,
      grade: requestedCriteria.grade,
      sessionYear: targetSessionYear,
      asOnDate: `31-03-${targetSessionYear}`,
      calculatedAge: { years, months, days, formatted: formattedAge },
      requiredCriteria: bandLabel,
      expectedBirthYearBand: requestedCriteria.birthYearBand,
      ...suggestedInfo,
      status: "OVERAGE",
      message: `Student exceeds the standard age band for ${requestedCriteria.grade} (${bandLabel}). Calculated age on 31st March ${targetSessionYear} is ${formattedAge}.`,
      suggestion: matchedBand
        ? `Suggested Class based on age (${formattedAge}): ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, Birth Year ${matchedBand.birthYearBand}, DOB ${matchedBand.dobWindow}).`
        : undefined,
      checkAndBalanceNote: isUpperRequested
        ? "For Classes 2nd–10th, admission depends on previous class passed marksheet and valid Transfer Certificate (T.C.); contact the admission office if child has prior schooling gap."
        : "Pre-primary & Class 1st admissions strictly follow the 31st March 2027 birth-year window.",
    };
  }

  // Exact match!
  return {
    eligible: true,
    grade: requestedCriteria.grade,
    sessionYear: targetSessionYear,
    asOnDate: `31-03-${targetSessionYear}`,
    calculatedAge: { years, months, days, formatted: formattedAge },
    requiredCriteria: bandLabel,
    expectedBirthYearBand: requestedCriteria.birthYearBand,
    ...suggestedInfo,
    status: "ELIGIBLE",
    message: `Congratulations! The child is eligible for ${requestedCriteria.grade} (Age: ${formattedAge} as on 31st March ${targetSessionYear}; required: ${bandLabel}).`,
    suggestion: matchedBand
      ? `Suggested Class confirmed: ${matchedBand.grade} (${matchedBand.minAgeYears}+ yrs, ${matchedBand.birthYearBand}).`
      : undefined,
    checkAndBalanceNote: isUpperRequested
      ? "Note: Valid previous class marksheet, Transfer Certificate (T.C.), Student PEN (Permanent Enrolment Number), and APAAR ID are also required for Class 2nd–10th."
      : "Meets exact 2027-28 birth-year eligibility as on 31st March 2027.",
  };
}

export const REQUIRED_DOCUMENTS = {
  nurseryToFirst: [
    {
      id: "birth_cert",
      title: "Birth Certificate (Municipal Corporation)",
      desc: "Birth Certificate issued by the Municipal Corporation. For Nursery (2027-28): Age 3+ as on 31st March 2027 (children born between 01/04/2023 to 31/03/2024).",
    },
    {
      id: "residence_proof",
      title: "Proof of Residence (Any One)",
      desc: "Ration card/Smart card in parents' name (with child's name), Domicile certificate of child/parents, Voter ID (EPIC) of any parent, Electricity/MTNL Telephone/Water bill or Passport in parent/child name, or Aadhar/UID card in any parent's name.",
    },
    {
      id: "student_aadhar",
      title: "Photocopy of Student & Parents Aadhar Card + 2 Photos",
      desc: "Valid Aadhar card copies of student and parents, plus 2 recent passport size photographs of the student.",
    },
    {
      id: "sibling_fee_slip",
      title: "For Sibling: Fee Bill Copy (Academic Session 2026-27)",
      desc: "A copy of fee bill issued by the school office for Academic Session 2026-27 (required only if sibling is enrolled at Sarvada Modern School).",
    },
    {
      id: "alumni_docs",
      title: "For Alumni: School Documents",
      desc: "Any documents related to school (applicable if a parent is an alumnus/alumna of Sarvada Modern School).",
    },
    {
      id: "single_parent_doc",
      title: "For Single Parents: Legal Supporting Document",
      desc: "Relevant legal document certifying single-parent status (applicable for Single Parent applicants).",
    },
    {
      id: "first_born_decl",
      title: "For First Born Child: Stamp Paper Declaration",
      desc: "Declaration by the parent on stamp paper certifying First Born Child status.",
    },
    {
      id: "caste_cert",
      title: "For SC / ST / OBC Category",
      desc: "Caste certificate enclosed herewith the registration form (applicable for reserved category applicants).",
    },
    {
      id: "pen_number",
      title: "PEN — Permanent Enrolment Number (LKG, UKG & Class 1st)",
      desc: "Student PEN (Permanent Enrolment Number) applicable for admissions into LKG, UKG, and Class 1st.",
    },
  ],
  class2ndTo9th: [
    { id: "student_aadhar", title: "Photocopy of Student Aadhar Card", desc: "Valid Aadhar card copy of the student" },
    { id: "previous_marksheet", title: "Photocopy of Previous School Marksheet", desc: "Report card / marksheet of the previous passed class" },
    { id: "transfer_certificate", title: "Transfer Certificate (T.C.)", desc: "Original T.C. issued by previous recognized or Govt. school" },
    { id: "student_pen", title: "Student PEN (Permanent Enrolment Number)", desc: "Permanent Enrolment Number (PEN) from previous school / UDISE+ record" },
    { id: "student_apaar_id", title: "Student APAAR ID", desc: "Automated Permanent Academic Account Registry (One Nation, One Student ID)" },
    { id: "parents_aadhar", title: "Photocopy of Student's Father & Mother Aadhar Card", desc: "Valid Aadhar card copies of both parents" },
    { id: "photographs", title: "2 Passport Size Photographs of Student", desc: "Recent color photographs of the student" },
    { id: "caste_cert", title: "SC / ST / OBC Certificate", desc: "Applicable only for SC / ST / OBC students (mandatory for quota)" }
  ]
};

export const RESIDENCE_PROOF_OPTIONS = [
  "Ration card / Smart Card issued in the name of parents (mother/father having name of child)",
  "Domicile certificate of child or his/her parents",
  "Voter identity card (EPIC) of any of the parents",
  "Electricity Bill / MTNL Telephone Bill / Water Bill / Passport in the name of any of the parents or child",
  "Aadhar Card / Unique Identity Card (UID) issued in the name of any of the parents",
];

export const POINTS_CRITERIA = [
  { criterion: "Distance", points: 60, desc: "Residence proximity to school campus" },
  { criterion: "Sibling", points: 20, desc: "Sibling studying in school (2026-27 fee bill copy required)" },
  { criterion: "Alumni", points: 10, desc: "Parents who are alumni of school (school documents required)" },
  { criterion: "Single parents", points: 5, desc: "Relevant legal document certifying single parent status" },
  { criterion: "First Born Child", points: 5, desc: "Declaration by the parent on stamp paper" },
];

export const NURSERY_ADMISSION_NOTICE_2027_28 = {
  session: "2027-28",
  sessionYear: 2027,
  classLabel: "Pre-School (Nursery)",
  ageCriteria: "3+ as on 31st March 2027 (Children born between 01/04/2023 to 31/03/2024)",
  formWindow: "From 1st December 2026 to 28th December 2026",
  timings: "Between 9:00 A.M. and 11:00 A.M. on all working days",
  lastDate: "28th December 2026 (Monday) by 11:00 A.M.",
  submissionLocation: "Primary School Building",
  verificationNote: "Produce relevant documents in original at verification along with self-attested photocopies attached to the Registration Form.",
  ewsNote: "EWS Seat as per Government Norms",
  downloadWebsite: "www.smsschool.net",
  portalFormPath: "/admission-form.pdf",
};

export const ADMISSION_SCHEDULE_2027_28 = [
  {
    particulars: "Commencement of admission process and availability of forms",
    date: "01/12/2026 (Tuesday)",
  },
  {
    particulars: "Last date of submission of application forms in school",
    date: "28/12/2026 (Monday) by 11:00 A.M.",
  },
  {
    particulars: "Display of First List of selected applicants (including waiting list)",
    date: "20/01/2027 (Wednesday)",
  },
  {
    particulars: "Display of Second List (If Any) (including waiting list)",
    date: "05/02/2027 (Friday)",
  },
  {
    particulars: "Subsequent list of admission, if any",
    date: "22/02/2027 (Monday)",
  },
  {
    particulars: "Closure of admission process",
    date: "12/03/2027 (Friday)",
  },
];

export const SCHOOL_INFO = {
  name: "Sarvada Modern Secondary School",
  affiliation: "CBSE Affiliated",
  schoolId: "1104340",
  established: 1972,
  address: "A/18 Gali No. 1, Sukkar Bazar, Sadatpur Extn., Karawal Nagar Road, New Delhi — 110094",
  phone: "+91 99994 39422",
  phoneDisplay: "+91 99994 39422",
  schoolTimings: "7:30 AM – 1:30 PM (Monday to Saturday)",
  officeHours: "Monday to Saturday, 8:00 AM – 2:30 PM (Nursery form window: 9:00 AM – 11:00 AM)",
  email: "sarvada@ymail.com",
  officialWebsite: "www.smsschool.net",
  currentAcademicSession: "2027-28",
  upcomingAcademicSession: "2027-28"
};

export type JourneyStage =
  | "DISCOVERY"
  | "ELIGIBILITY_EVALUATED"
  | "DOCUMENTS_REVIEWED"
  | "COLLECTING_DETAILS"
  | "REGISTERED";

export interface AdmissionJourneyContext {
  stage: JourneyStage;
  grade?: string;
  dob?: string;
  calculatedAge?: string;
  isEligible?: boolean;
  studentName?: string;
  parentName?: string;
  fatherName?: string;
  motherName?: string;
  address?: string;
  phone?: string;
  referenceNumber?: string;
  distanceKm?: number;
  calculatedPoints?: number;
  language?: string;
  languageName?: string;
}

