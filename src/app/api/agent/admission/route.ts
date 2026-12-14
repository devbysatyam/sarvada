import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  checkEligibility,
  getRequiredDocuments,
  getAdmissionSchedule,
  calculatePoints,
  submitAdmissionLead,
  checkApplicationStatus,
  findExistingLeads,
} from "@/lib/admission-tools";
import {
  SCHOOL_INFO,
  POINTS_CRITERIA,
  ADMISSION_SCHEDULE_2027_28,
  NURSERY_ADMISSION_NOTICE_2027_28,
  AGE_ELIGIBILITY_CHART_2027_28,
  detectInvalidDateAttempt,
  extractDobFromText,
  formatAgeCriteriaOverview,
  parseFlexibleDob,
  AdmissionJourneyContext,
} from "@/lib/admission-knowledge";
import { validateIndianPhone } from "@/lib/validation";
import {
  DetectedLanguage,
  resolveTurnLanguage,
  getLocalizedSuggestedActions,
} from "@/lib/language-detect";

// ─────────────────────────────────────────────────────────────
// SYSTEM INSTRUCTION WITH STRICT GUARDRAILS & AUTO LANGUAGE MIRRORING
// ─────────────────────────────────────────────────────────────
function buildSystemInstruction(
  ctx: AdmissionJourneyContext,
  detectedLang: DetectedLanguage
) {
  return `
You are "Sarvada Shiksha Mitra" (सर्वदा शिक्षा मित्र), the official AI Admission Counselor for Sarvada Modern Secondary School, Sadatpur, Karawal Nagar, Delhi (Est. 1972, CBSE Affiliated, School ID: 1104340, Contact: +91 99994 39422).

CRITICAL AUTO LANGUAGE DETECTION & MIRRORING MANDATE:
1. ALWAYS inspect the user's LATEST message carefully to identify their exact language and writing script.
2. AUTOMATICALLY FOLLOW & MIRROR THE USER'S CURRENT LANGUAGE:
   - If the user writes in **English** -> Reply 100% in natural, polite **English** (even if earlier conversation turns used Hindi or another language).
   - If the user writes in **Hindi (Devanagari script, e.g. मुझे कक्षा 3 में दाखिला चाहिए)** -> Reply 100% in natural, polite **Hindi in Devanagari script**.
   - If the user writes in **Hinglish (Hindi written in Roman/Latin script, e.g. "mujhe 3rd class me admission lena hai", "fees kitni hai")** -> Reply in friendly, natural **Hinglish (Roman script)** so it matches their exact style and script.
   - If the user writes in **ANY OTHER LANGUAGE** (e.g. Marathi, Punjabi, Bengali, Gujarati, Tamil, Telugu, Kannada, Malayalam, Urdu, Odia, Bhojpuri, Nepali, Arabic, Spanish, French, German, etc.) -> Identify that exact language and script from their message and write your ENTIRE response in that SAME language and script!
   - If the user explicitly asks to switch languages (e.g., "talk in English", "Hindi mein baat karo", "reply in Punjabi") -> Switch immediately and exclusively to the requested language.
   - ONLY if the user's latest message has no language words (such as a bare phone number "9876543210", a date "15-05-2021", or a standalone person name) -> Continue in their previously active language: **${detectedLang.name} (${detectedLang.script} script)**.
3. LOCALIZE EVERYTHING: Translate headings, checklists, age-eligibility results, 100-point criteria, registration confirmations, phone validation errors, and follow-up questions into the user's active language. Never revert mid-reply to English or Hindi when the user is speaking another language! Keep only fixed official identifiers (e.g. "Sarvada Modern Secondary School", "CBSE 1104340", "DOE", "SMS-ADM-...", "+91 99994 39422") as needed.

Current Heuristic Language Hint (override if user's latest message is in another language): ${detectedLang.name} (${detectedLang.code})

STRICT GUARDRAILS & INSTRUCTIONS:
1. SCOPE GUARDRAIL: Only assist with Sarvada Modern Secondary School admissions, CBSE curriculum, DOE age criteria, required documents, campus facilities, fees overview, and student inquiry registration. Politely decline off-topic queries (coding, politics, general trivia, other schools) in the user's active language.
2. CONVERSATIONAL CONTINUITY: Remember details already shared by the parent (Target Class: ${ctx.grade || "None"}, DOB: ${ctx.dob || "None"}, Student: ${ctx.studentName || "None"}, Parent: ${ctx.parentName || ctx.fatherName || "None"}, Phone: ${ctx.phone || "None"}). Never re-ask details you already captured.
3. PHONE NUMBER VALIDATION CRITERIA: Before calling 'submitAdmissionLead', ensure the parent's contact number is a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (optional +91 or 0 prefix allowed, no repeating dummy digits like 9999999999). If invalid, politely explain the phone criteria in the user's language and ask for a valid 10-digit mobile number.
4. NO OPTION OVERLOAD: Answer ONLY what was asked concisely. Do NOT repeat a long menu of bullet points in every message.
5. ONE CLEAR NEXT STEP: At the end of your answer, ask AT MOST ONE relevant question in the user's language to guide the parent forward.
6. NO WHATSAPP ADMISSION SUPPORT: The school does NOT handle admissions or inquiries via WhatsApp. Never tell parents to contact via WhatsApp or provide WhatsApp links. Guide them to call the Admission Desk directly (+91 99994 39422), download the PDF application form, or visit the school campus (Sadatpur, Karawal Nagar, Delhi).
7. PLACEHOLDER & INPUT CONTINUITY FILTERING: NEVER treat button labels, instructional prompts, or short filler replies ("Enter Student Name", "Enter Parent Name", "Enter 10-digit Mobile Number", "Submit Inquiry", "Submit Registration Details", "Yes", "Ok", "Proceed", "Check Age Eligibility") as actual person names. If the user sends a prompt phrase like "Enter Student Name", politely ask them to type the real name.
8. FLEXIBLE DOB & AGE CRITERIA RULES: Accept dates in DD-MM-YY (e.g. 15-05-22), DD/MM/YY, DD.MM.YY, DD-MM-YYYY, YYYY-MM-DD, or month-name format ("15 May 2022"), converting to YYYY-MM-DD before calling 'checkEligibility'. If the user asks about "age criteria" WITHOUT giving a DOB, call 'getAgeCriteriaChart' and share the 2027-28 criteria directly before inviting them to share their child's DOB.

CURRENT PARENT JOURNEY STATE:
• Active Academic Session: **2027-28** (Pre-School / Nursery & K–10 Inquiries)
• Active Language: ${detectedLang.name} [${detectedLang.code}]
• Stage: ${ctx.stage}
• Target Grade/Class: ${ctx.grade || "Not specified yet"}
• Child Date of Birth: ${ctx.dob || "Not specified yet"}
• Age Calculated: ${ctx.calculatedAge || "N/A"}
• Eligibility: ${ctx.isEligible === true ? "Eligible" : ctx.isEligible === false ? "Not Eligible" : "Pending"}
• Student Name: ${ctx.studentName || "Not specified"}
• Parent/Father Name: ${ctx.parentName || ctx.fatherName || "Not specified"}
• Mother Name: ${ctx.motherName || "Not specified"}
• Mobile Number: ${ctx.phone || "Not specified"}
• Reference Number: ${ctx.referenceNumber || "None"}

OFFICIAL CAMPUS & SCHOOL TIMINGS (VERIFIED GROUNDED FACTS):
• School Name: Sarvada Modern Secondary School (Est. 1972, CBSE Affiliated, School ID: 1104340)
• School Timings: **${SCHOOL_INFO.schoolTimings}**
• Office & Admission Desk Hours: **${SCHOOL_INFO.officeHours}**
• Address: **${SCHOOL_INFO.address}**
• Helpline: **${SCHOOL_INFO.phoneDisplay}**

OFFICIAL PRE-SCHOOL (NURSERY) ADMISSION NOTICE & FACTS (SESSION 2027-28):
• Session: **2027-28** (For Pre-School / Nursery & K–10 Admissions). Always evaluate age as on **31st March 2027** (sessionYear = 2027).
• Nursery Age Eligibility: **3+ years as on 31st March 2027 (Children born between 01/04/2023 and 31/03/2024)**.
• Form Window & Timings: **1st December 2026 to 28th December 2026** (working days between **9:00 A.M. and 11:00 A.M.** at **Primary School Building**; last date **28/12/2026 by 11:00 A.M.**). Downloadable form at **www.smsschool.net** or on this portal (/admission-form.pdf).
• Merit List Schedule (General Category 2027-28):
  - Commencement & availability of forms: **01/12/2026 (Tuesday)**
  - Last date of submission: **28/12/2026 (Monday) by 11:00 A.M.**
  - Display of 1st List (incl. waiting list): **20/01/2027 (Wednesday)**
  - Display of 2nd List (if any, incl. waiting list): **05/02/2027 (Friday)**
  - Subsequent list (if any): **22/02/2027 (Monday)**
  - Closure of admission process: **12/03/2027 (Friday)**
• EWS Quota: **EWS Seat as per Government Norms**.
• 100-Point Pre-School Admission Criteria (2027-28): Distance (60 pts), Sibling (20 pts — copy of 2026-27 school fee bill required), Alumni (10 pts — any school documents required), Single parents (05 pts — relevant legal document certifying single-parent status), First Born Child (05 pts — declaration by parent on stamp paper) = **100 points total**.
• Nursery Document Rules: Produce relevant documents in ORIGINAL at verification along with SELF-ATTESTED photocopies attached to Registration Form. Mandatory for all: Municipal Birth Certificate + Proof of Residence (Any ONE of: Ration/Smart card in parents' name with child's name, Domicile certificate of child/parents, Voter ID EPIC of parent, Electricity/MTNL Telephone/Water bill or Passport in parent/child name, or Aadhar/UID in parent's name). Category: SC/ST/OBC certificate enclosed with registration form.

OFFICIAL 2027-28 AGE & BIRTH-YEAR ELIGIBILITY CHART (AS ON 31ST MARCH 2027):
- Age 2+ | Birth Year 2024-25 (01/04/2024 – 31/03/2025) → Class **P/W (Play Way)**
- Age 3+ | Birth Year 2023-24 (01/04/2023 – 31/03/2024) → Class **Nur (Nursery)**
- Age 4+ | Birth Year 2022-23 (01/04/2022 – 31/03/2023) → Class **LKG**
- Age 5+ | Birth Year 2021-22 (01/04/2021 – 31/03/2022) → Class **UKG**
- Age 6+ | Birth Year 2020-21 (01/04/2020 – 31/03/2021) → Class **1st**
- Age 7+ | Birth Year 2019-20 (01/04/2019 – 31/03/2020) → Class **2nd**
- Age 8+ | Birth Year 2018-19 (01/04/2018 – 31/03/2019) → Class **3rd**
- Age 9+ | Birth Year 2017-18 (01/04/2017 – 31/03/2018) → Class **4th**
- Age 10+ | Birth Year 2016-17 (01/04/2016 – 31/03/2017) → Class **5th**
- Age 11+ | Birth Year 2015-16 (01/04/2015 – 31/03/2016) → Class **6th**
- Age 12+ | Birth Year 2014-15 (01/04/2014 – 31/03/2015) → Class **7th**
- Age 13+ | Birth Year 2013-14 (01/04/2013 – 31/03/2014) → Class **8th**
- Age 14+ | Birth Year 2012-13 (01/04/2012 – 31/03/2013) → Class **9th**
- Age 15+ | Birth Year 2011-12 (01/04/2011 – 31/03/2012) → Class **10th**

MANDATORY AGE CHECKS, BALANCES & CLASS SUGGESTION RULES:
- ALWAYS call 'checkEligibility(dob, grade, 2027)' whenever a child's DOB or birth year is shared (even if no class was named — pass grade="" to auto-detect the matching class).
- BASED ON THE AGE CALCULATION AS ON 31ST MARCH 2027, ALWAYS EXPLICITLY STATE WHICH CLASS CAN BE SUGGESTED ('suggestedClass' + matching birth-year band) alongside the child's exact calculated age:
  * If only DOB/age is given: Suggest the exact matching class from P/W (2+) through Class 10th (15+) and invite the parent to proceed with registration or review documents for that class.
  * If requested class differs from age chart (UNDERAGE / OVERAGE): Clearly explain why they are underage/overage for the requested class AND explicitly recommend the age-appropriate Suggested Class ('suggestedClass') with its birth-year window.
  * Check boundary under-2 (<2 yrs as on 31/03/2027): State child is below minimum Play Way (P/W, 2+) cut-off and advise applying next session.
  * Check boundary 16+ (>=16 yrs as on 31/03/2027): Explain the chart covers up to Class 10th (15+, 2011-12) and advise calling Admission Desk (+91 99994 39422) with prior TC/marksheets.
  * Upper-class check (Class 2nd to 10th): Remind parents that admission also requires a valid Transfer Certificate (T.C.), previous passed class marksheet, Student PEN (Permanent Enrolment Number), and APAAR ID.
  * Consistency guard before calling 'submitAdmissionLead': Verify target class & valid 10-digit Indian mobile number, and flag any DOB-grade mismatch politely before finalizing.

JOURNEY MILESTONES:
1. ELIGIBILITY: If class or DOB is mentioned, call 'checkEligibility' (sessionYear=2027) against DOE Delhi & 2027-28 Age Chart rules (as of 31st March 2027: P/W 2+, Nursery 3+, LKG 4+, UKG 5+, 1st 6+, 2nd 7+, 3rd 8+, 4th 9+, 5th 10+, 6th 11+, 7th 12+, 8th 13+, 9th 14+, 10th 15+), and ALWAYS state which class can be suggested based on age.
2. SCHEDULE & DATES: If parent asks about important dates, form availability, last date, timings, EWS, or merit lists, call 'getAdmissionSchedule' or answer directly using the grounded 2027-28 dates above.
3. DOCUMENTS: Call 'getRequiredDocuments' for Play Way–Class 1st or Class 2nd–10th.
4. REGISTRATION: Collect Student Name, Class, Parent Name, and valid 10-digit Mobile Number (6-9 start). Call 'submitAdmissionLead' once all 4 valid fields are ready.
`;
}

const toolDeclarations = [
  {
    name: "checkEligibility",
    description: "Checks if a child is eligible for a grade based on DOB as on 31st March 2027 (P/W 2+ through Class 10th 15+) and always identifies which class can be suggested based on age calculation.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        dob: { type: Type.STRING, description: "Date of Birth (YYYY-MM-DD or DD-MM-YYYY)" },
        grade: { type: Type.STRING, description: "Optional target class (e.g. Play Way, Nursery, LKG, UKG, Class 1st..Class 10th). Leave empty to auto-suggest best class from DOB." },
        sessionYear: { type: Type.NUMBER, description: "Session starting year (default 2027)" },
      },
      required: ["dob"],
    },
  },
  {
    name: "getAgeCriteriaChart",
    description: "Returns the official 2027-28 Age & Birth-Year Criteria (as on 31st March 2027) for a specific class or the full P/W (2+) to Class 10th (15+) chart when no DOB has been provided yet.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        grade: { type: Type.STRING, description: "Optional class name (e.g. Nursery, LKG, UKG, Class 1st..10th). Leave empty for full chart." },
      },
    },
  },
  {
    name: "updateApplicantDetails",
    description: "Safely stores validated applicant details extracted from the user's message (grade, DOB, real studentName, real parentName, valid 10-digit phone, address) into journey state before proceeding. Never pass placeholder labels like 'Enter Student Name'.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        grade: { type: Type.STRING, description: "Target class applying for" },
        dob: { type: Type.STRING, description: "Child DOB (normalized YYYY-MM-DD or DD-MM-YYYY)" },
        studentName: { type: Type.STRING, description: "Actual student full name (never placeholder text)" },
        parentName: { type: Type.STRING, description: "Actual father/mother full name (never placeholder text)" },
        phone: { type: Type.STRING, description: "10-digit Indian mobile number starting with 6-9" },
        address: { type: Type.STRING, description: "Locality / address" },
      },
    },
  },
  {
    name: "getAdmissionSchedule",
    description: "Returns the official 2027-28 Pre-School (Nursery) admission schedule, last dates, form timings, and EWS/age notice rules.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "getRequiredDocuments",
    description: "Returns the official document checklist for Nursery to 1st or Class 2nd to 9th.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        grade: { type: Type.STRING, description: "Grade/class name (e.g. Nursery, 1st, Class 6th)" },
      },
      required: ["grade"],
    },
  },
  {
    name: "calculatePointsCriteria",
    description: "Calculates the 100-point pre-school admission score.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        distanceKm: { type: Type.NUMBER, description: "Distance in KM from school" },
        hasSibling: { type: Type.BOOLEAN, description: "Sibling currently in school" },
        isAlumni: { type: Type.BOOLEAN, description: "Alumni parent" },
        isSingleParent: { type: Type.BOOLEAN, description: "Single parent" },
        isFirstChild: { type: Type.BOOLEAN, description: "First child" },
      },
      required: ["distanceKm"],
    },
  },
  {
    name: "submitAdmissionLead",
    description: "Saves verified admission lead to Firestore and generates an official reference number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        studentName: { type: Type.STRING, description: "Student's full name" },
        parentName: { type: Type.STRING, description: "Parent's full name" },
        phone: { type: Type.STRING, description: "10-digit mobile number" },
        grade: { type: Type.STRING, description: "Class applying for" },
        dob: { type: Type.STRING, description: "Child Date of Birth (optional)" },
        notes: { type: Type.STRING, description: "Any query or note" },
      },
      required: ["studentName", "parentName", "phone", "grade"],
    },
  },
  {
    name: "checkApplicationStatus",
    description: "Looks up existing admission application status by phone or reference number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        phoneOrRef: { type: Type.STRING, description: "Phone number or reference number" },
      },
      required: ["phoneOrRef"],
    },
  },
];

async function executeAgentTool(name: string, args: Record<string, any>) {
  switch (name) {
    case "checkEligibility": {
      const parsed = parseFlexibleDob(String(args.dob || ""));
      const normalizedDob = parsed
        ? `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`
        : String(args.dob || "");
      const res = checkEligibility(normalizedDob, args.grade, args.sessionYear || 2027);
      return { ...res, normalizedDob };
    }
    case "getAgeCriteriaChart":
      return {
        session: "2027-28",
        asOnDate: "31-03-2027",
        summaryText: formatAgeCriteriaOverview(String(args.grade || ""), false),
        chart: AGE_ELIGIBILITY_CHART_2027_28,
      };
    case "updateApplicantDetails": {
      const cleaned: Record<string, string> = {};
      if (args.grade && typeof args.grade === "string" && !isPlaceholderOrCommandPhrase(args.grade)) {
        cleaned.grade = args.grade.trim();
      }
      if (args.dob && typeof args.dob === "string") {
        const dt = parseFlexibleDob(args.dob);
        if (dt) {
          cleaned.dob = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        }
      }
      if (args.studentName && typeof args.studentName === "string" && !isPlaceholderOrCommandPhrase(args.studentName)) {
        cleaned.studentName = args.studentName.trim();
      }
      if (args.parentName && typeof args.parentName === "string" && !isPlaceholderOrCommandPhrase(args.parentName)) {
        cleaned.parentName = args.parentName.trim();
      }
      if (args.phone && typeof args.phone === "string") {
        const phoneCheck = validateIndianPhone(args.phone);
        if (phoneCheck.valid) cleaned.phone = phoneCheck.normalized;
      }
      if (args.address && typeof args.address === "string" && !isPlaceholderOrCommandPhrase(args.address)) {
        cleaned.address = args.address.trim();
      }
      return { updated: cleaned };
    }
    case "getAdmissionSchedule":
      return getAdmissionSchedule();
    case "getRequiredDocuments":
      return getRequiredDocuments(args.grade);
    case "calculatePointsCriteria":
      return calculatePoints({
        distanceKm: Number(args.distanceKm) || 0,
        hasSibling: Boolean(args.hasSibling),
        isAlumni: Boolean(args.isAlumni),
        isSingleParent: Boolean(args.isSingleParent),
        isFirstChild: Boolean(args.isFirstChild),
      });
    case "submitAdmissionLead": {
      const student = String(args.studentName || "").trim();
      const parent = String(args.parentName || "").trim();
      if (!student || isPlaceholderOrCommandPhrase(student)) {
        return {
          success: false,
          error: "Missing valid Student Name",
          message: "Please ask the parent for the student's actual full name before registering.",
        };
      }
      if (!parent || isPlaceholderOrCommandPhrase(parent)) {
        return {
          success: false,
          error: "Missing valid Parent Name",
          message: "Please ask the parent for the father or mother's actual full name before registering.",
        };
      }
      const phoneCheck = validateIndianPhone(args.phone || "");
      if (!phoneCheck.valid) {
        return {
          success: false,
          error: phoneCheck.error || "Invalid Indian mobile number.",
          message:
            phoneCheck.error ||
            "Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
        };
      }
      return await submitAdmissionLead({ ...args, studentName: student, parentName: parent, phone: phoneCheck.normalized } as any);
    }
    case "checkApplicationStatus":
      return await checkApplicationStatus(args.phoneOrRef);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

type ReplyLangMode = "en" | "hi" | "hinglish";

function getReplyLangMode(langCode?: string): ReplyLangMode {
  if (langCode === "hi") return "hi";
  if (langCode === "hinglish") return "hinglish";
  return "en";
}

function pickLang<T>(mode: ReplyLangMode, variants: { en: T; hi: T; hinglish: T }): T {
  if (mode === "hi") return variants.hi;
  if (mode === "hinglish") return variants.hinglish;
  return variants.en;
}

// Generate context-aware suggested actions matching current journey stage
function generateSuggestedActions(ctx: AdmissionJourneyContext): string[] {
  return getLocalizedSuggestedActions(ctx.language || "en", ctx.stage, ctx.grade);
}

const PLACEHOLDER_OR_COMMAND_PHRASES = new Set([
  "enter student name",
  "enter parent name",
  "enter father name",
  "enter mother name",
  "enter name",
  "enter 10-digit mobile number",
  "enter mobile number",
  "submit inquiry",
  "submit registration details",
  "register admission inquiry",
  "register inquiry",
  "start admission registration",
  "check age eligibility",
  "required documents",
  "2027-28 age criteria",
  "school timings & location",
  "school timings & address",
  "play way (age 2+)",
  "nursery (age 3+)",
  "lkg (age 4+)",
  "class 1st (age 6+)",
  "class 2nd to 10th",
  "student name",
  "parent name",
  "father name",
  "mother name",
  "full name",
  "name",
  "enter",
  "none",
  "na",
  "n/a",
  "null",
  "undefined",
  "test",
  "yes",
  "no",
  "ok",
  "okay",
  "proceed",
  "ok proceed",
  "okay proceed",
  "continue",
  "next",
  "sure",
  "haan",
  "nahi",
  "aage",
  "submit",
  "details",
  "छात्र का नाम दर्ज करें",
  "पिता/माता का नाम लिखें",
  "10 अंकों का मोबाइल नंबर दर्ज करें",
  "विवरण दर्ज करें",
  "उम्र पात्रता जांचें",
  "आवश्यक दस्तावेज",
  "स्कूल का समय व पता",
]);

function isPlaceholderOrCommandPhrase(raw: string): boolean {
  const norm = (raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!norm) return true;
  if (PLACEHOLDER_OR_COMMAND_PHRASES.has(norm)) return true;
  if (
    /^(?:enter|type|provide|give|write|share|submit|click|select)\s+(?:student|parent|father|mother|child|full|your|the|10-digit|mobile|phone|registration|admission)?\s*(?:name|number|details|inquiry)?$/i.test(
      norm
    )
  ) {
    return true;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────
// SEMANTIC AGENTIC CLAUSE PARSER & ENTITY BINDER
// Eliminates brittle regexes by parsing labeled spans and multi-field inputs
// ─────────────────────────────────────────────────────────────
function extractEntities(
  text: string,
  currentCtx: AdmissionJourneyContext
): {
  updates: Partial<AdmissionJourneyContext>;
  invalidPhoneError?: string;
  invalidDobToken?: string;
  placeholderIntent?: "studentName" | "parentName" | "phone";
} {
  const updates: Partial<AdmissionJourneyContext> = {};
  let invalidPhoneError: string | undefined;
  let placeholderIntent: "studentName" | "parentName" | "phone" | undefined;

  const trimmedInput = text.trim();
  if (/^(?:enter\s+student\s+name|छात्र\s+का\s+नाम\s+दर्ज\s+करें)$/i.test(trimmedInput)) {
    placeholderIntent = "studentName";
  } else if (/^(?:enter\s+(?:parent|father|mother)\s+name|पिता\/माता\s+का\s+नाम\s+लिखें)$/i.test(trimmedInput)) {
    placeholderIntent = "parentName";
  } else if (/^(?:enter\s+10-digit\s+mobile\s+number|10\s+अंकों\s+का\s+मोबाइल\s+नंबर\s+दर्ज\s+करें)$/i.test(trimmedInput)) {
    placeholderIntent = "phone";
  }

  // Strip date-like tokens BEFORE scanning for digits/phones so "15-05-22" or "12-12-1212" never triggers phone validation
  const textWithoutDates = text.replace(/\b\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\b/g, " ");

  // 1. Direct & Labeled Phone Extraction + Strict Validation
  const labeledPhoneMatch = textWithoutDates.match(
    /\b(?:number|phone|mobile|mob|contact|no|num)\b\s*[:=-]?\s*([+\d][\d\s\-()]{3,20})/i
  );
  const standalonePhoneMatch = textWithoutDates.match(
    /(?:(?:\+?91|0)[\s-]*)?([6-9]\d{4}[\s-]?\d{5})\b/
  );
  const anyLongDigitsMatch = textWithoutDates.match(/\b(\d{5,15})\b/);

  const phoneCandidate =
    labeledPhoneMatch?.[1] ||
    standalonePhoneMatch?.[0] ||
    (currentCtx.stage === "COLLECTING_DETAILS" && anyLongDigitsMatch
      ? anyLongDigitsMatch[1]
      : "");

  if (phoneCandidate) {
    const phoneCheck = validateIndianPhone(phoneCandidate);
    if (phoneCheck.valid) {
      updates.phone = phoneCheck.normalized;
    } else if (
      labeledPhoneMatch ||
      currentCtx.stage === "COLLECTING_DETAILS" ||
      /^\s*[+\d][\d\s\-()]{4,20}\s*$/.test(textWithoutDates)
    ) {
      invalidPhoneError = phoneCheck.error;
    }
  }

  // 2. Unified DOB Extraction (DD-MM-YY, DD/MM/YY, DD.MM.YY, DD-MM-YYYY, YYYY-MM-DD, Month names)
  const parsedDob = extractDobFromText(text);
  let invalidDobToken: string | undefined;
  if (parsedDob) {
    updates.dob = parsedDob;
  } else {
    const badDate = detectInvalidDateAttempt(text);
    if (badDate) {
      invalidDobToken = badDate;
    }
  }

  // 3. Direct Reference Number Extraction
  const refMatch = text.match(/\bSMS-ADM-\d{4}-\d{4,5}\b/i);
  if (refMatch) {
    updates.referenceNumber = refMatch[0].toUpperCase();
  }

  // 4. Grade / Class Extraction
  if (/\bp\s*\/?\s*w\b|play\s*way|playgroup|प्लेवे|प्ले\s*ग्रुप/i.test(text)) {
    updates.grade = "Play Way (P/W)";
  } else if (/nursery|pre-school|kg-1|नर्सरी/i.test(text)) {
    updates.grade = "Nursery";
  } else if (/\blkg\b|l\.k\.g|एलकेजी/i.test(text)) {
    updates.grade = "LKG";
  } else if (/\bukg\b|u\.k\.g|यूकेजी/i.test(text)) {
    updates.grade = "UKG";
  } else if (/\b(?:class\s*1(?:st)?|1st\s*(?:class)?|first\s*class|कक्षा\s*1(?!\d)|पहली\s*कक्षा)\b/i.test(text)) {
    updates.grade = "Class 1st";
  } else {
    const gradeMatch = text.match(/\b(?:class\s*([2-9]|1[0-2])(?:nd|rd|th)?|([2-9]|1[0-2])(?:nd|rd|th)\s*(?:class)?|([2-9]|1[0-2])\s*class|कक्षा\s*([2-9]|1[0-2])|([2-9]|1[0-2])\s*वीं)\b/i);
    if (gradeMatch) {
      const gNum = parseInt(gradeMatch[1] || gradeMatch[2] || gradeMatch[3] || gradeMatch[4] || gradeMatch[5], 10);
      const suffix = gNum === 2 ? "nd" : gNum === 3 ? "rd" : "th";
      updates.grade = `Class ${gNum}${suffix}`;
    } else {
      const wordMap: Record<string, string> = {
        "2nd": "Class 2nd", second: "Class 2nd", "दूसरी": "Class 2nd", doosri: "Class 2nd", dusri: "Class 2nd",
        "3rd": "Class 3rd", third: "Class 3rd", "तीसरी": "Class 3rd", teesri: "Class 3rd",
        "4th": "Class 4th", fourth: "Class 4th", "चौथी": "Class 4th", chauthi: "Class 4th",
        "5th": "Class 5th", fifth: "Class 5th", "पांचवीं": "Class 5th", panchvi: "Class 5th",
        "6th": "Class 6th", sixth: "Class 6th", "छठी": "Class 6th", chhati: "Class 6th",
        "7th": "Class 7th", seventh: "Class 7th", "सातवीं": "Class 7th", saatvi: "Class 7th",
        "8th": "Class 8th", eighth: "Class 8th", "आठवीं": "Class 8th", aathvi: "Class 8th",
        "9th": "Class 9th", ninth: "Class 9th", "नौवीं": "Class 9th", nauvi: "Class 9th",
        "10th": "Class 10th", tenth: "Class 10th", "दसवीं": "Class 10th", dasvi: "Class 10th",
      };
      for (const [kw, cls] of Object.entries(wordMap)) {
        if (new RegExp(`\\b${kw}\\b`, "i").test(text)) {
          updates.grade = cls;
          break;
        }
      }
    }
  }

  // 5. Locality / Address Extraction
  const localityPatterns = [
    { pattern: /\b(?:karawal\s*nagar|karaawal\s*nagar|karwal\s*nagar|करावल\s*नगर)\b/i, name: "Karawal Nagar" },
    { pattern: /\b(?:sadatpur|सादतपुर|सादतपर)\b/i, name: "Sadatpur Extension" },
    { pattern: /\b(?:khajuri|khajoori|खजूरी)\b/i, name: "Khajuri Khas" },
    { pattern: /\b(?:mustafabad|मुस्तफाबाद)\b/i, name: "Mustafabad" },
    { pattern: /\b(?:shiv\s*vihar|शिव\s*विहार)\b/i, name: "Shiv Vihar" },
    { pattern: /\b(?:bhajanpura|भजनपुरा)\b/i, name: "Bhajanpura" },
    { pattern: /\b(?:yamuna\s*vihar|यमुना\s*विहार)\b/i, name: "Yamuna Vihar" },
    { pattern: /\b(?:tukmirpur|तुकमीरपुर)\b/i, name: "Tukmirpur" },
    { pattern: /\b(?:sonia\s*vihar|सोनिया\s*विहार)\b/i, name: "Sonia Vihar" },
    { pattern: /\b(?:sabhapur|सभापुर)\b/i, name: "Sabhapur" },
    { pattern: /\b(?:dayalpur|दयालपुरा|दयालपर)\b/i, name: "Dayalpur" },
    { pattern: /\b(?:gokalpuri|गोकलपुरी)\b/i, name: "Gokalpuri" },
    { pattern: /\b(?:harsh\s*vihar|हर्ष\s*विहार)\b/i, name: "Harsh Vihar" },
    { pattern: /\b(?:johripur|जोहरीपुर)\b/i, name: "Johripur" },
    { pattern: /\b(?:maujpur|मौजपुर)\b/i, name: "Maujpur" },
  ];
  for (const loc of localityPatterns) {
    if (loc.pattern.test(text)) {
      updates.address = loc.name;
      break;
    }
  }

  // 6. SEMANTIC KEYED-LABEL PARSER: Handles compound multi-field inputs in ANY order
  // e.g. "NAME SATYAM MISHRA ADRESS KARWAL NAGAR FATHER NAME MAHENDRA MISHRA , MOTHER NAME RANJANA MISHRA AND NUMBER 7276520057"
  const labelAnchors = [
    { target: "fatherName", regex: /\b(?:father(?:'s)?\s*(?:name|ka\s*naam)|pita(?:\s*ka)?\s*naam|papa(?:\s*ka)?\s*naam)\b\s*[:=-]?/i },
    { target: "motherName", regex: /\b(?:mother(?:'s)?\s*(?:name|ka\s*naam)|mata(?:\s*ka)?\s*naam|mummy(?:\s*ka)?\s*naam)\b\s*[:=-]?/i },
    { target: "studentName", regex: /\b(?:name\s*of\s*(?:the\s*)?student|student(?:'s)?\s*(?:name|ka\s*naam)|child(?:'s)?\s*(?:name|ka\s*naam)|name\s*of\s*(?:the\s*)?child|bacche\s*ka\s*naam|chhatra\s*ka\s*naam|beta\s*ka\s*naam|beti\s*ka\s*naam)\b\s*[:=-]?/i },
    { target: "address", regex: /\b(?:adress|address|pata|rehta\s*hu|rehte\s*hai|location|area)\b\s*[:=-]?/i },
    { target: "phone", regex: /\b(?:number|phone|mobile|mob|contact|no)\b\s*[:=-]?/i },
    { target: "dob", regex: /\b(?:date\s*of\s*birth|dob|janam\s*tithi)\b\s*[:=-]?/i },
    { target: "directive", regex: /\b(?:aur\s*kuch\s*chahiye|proces\s*karo|process\s*karo|agla|kya\s*dena\s*hoga|kaise\s*hoga)\b/i },
    // Standalone "name" or "naam" anchor (ONLY if not part of father/mother/child name)
    { target: "studentNameFallback", regex: /(?<!\b(?:father|mother|pita|papa|mata|mummy|child|student|bacche)\s*)\b(?:name|naam)\b\s*[:=-]?/i }
  ];

  const occurrences: { target: string; start: number; end: number; matchedText: string }[] = [];
  const occupiedSpans: { start: number; end: number }[] = [];

  for (const anchor of labelAnchors) {
    let match;
    const globalRegex = new RegExp(anchor.regex.source, "gi");
    while ((match = globalRegex.exec(text)) !== null) {
      const start = match.index;
      const end = match.index + match[0].length;
      
      const overlaps = occupiedSpans.some(s => (start >= s.start && start < s.end) || (end > s.start && end <= s.end));
      if (!overlaps) {
        occupiedSpans.push({ start, end });
        occurrences.push({
          target: anchor.target === "studentNameFallback" ? "studentName" : anchor.target,
          start,
          end,
          matchedText: match[0]
        });
      }
    }
  }

  occurrences.sort((a, b) => a.start - b.start);

  for (let i = 0; i < occurrences.length; i++) {
    const current = occurrences[i];
    const nextStart = i + 1 < occurrences.length ? occurrences[i + 1].start : text.length;
    const rawVal = text.substring(current.end, nextStart).trim();

    const cleanVal = rawVal
      .replace(/^[,\-:=]+|[,\-:=]+$/g, "")
      .replace(/\b(?:and|aur|hai|hain|is|to|bhi|ka|ki|ke)\b$/gi, "")
      .trim();

    const looksLikeNonNamePhrase = (val: string) =>
      isPlaceholderOrCommandPhrase(val) ||
      /[?!]/.test(val) ||
      /\b(?:born|was|which|class|age|eligible|eligibility|dob|when|how|what|schedule|document|fees|point|list|old|years?|yrs|enter|type|provide|submit|register|proceed|criteria)\b/i.test(
        val
      ) ||
      val.split(/\s+/).filter(Boolean).length > 5;

    if (current.target === "studentName" && !updates.studentName) {
      const sanitized = cleanVal.replace(/[0-9]/g, "").replace(/\s+/g, " ").trim();
      if (sanitized.length >= 2 && !sanitized.toLowerCase().includes("sarvada") && !looksLikeNonNamePhrase(sanitized)) {
        updates.studentName = sanitized;
      }
    } else if (current.target === "fatherName" && !updates.fatherName) {
      const sanitized = cleanVal.replace(/[0-9]/g, "").replace(/\s+/g, " ").trim();
      if (sanitized.length >= 2 && !looksLikeNonNamePhrase(sanitized)) {
        updates.fatherName = sanitized;
        updates.parentName = sanitized;
      }
    } else if (current.target === "motherName" && !updates.motherName) {
      const sanitized = cleanVal.replace(/[0-9]/g, "").replace(/\s+/g, " ").trim();
      if (sanitized.length >= 2 && !looksLikeNonNamePhrase(sanitized)) {
        updates.motherName = sanitized;
      }
    } else if (current.target === "address" && !updates.address) {
      if (cleanVal.length >= 3 && !isPlaceholderOrCommandPhrase(cleanVal)) {
        updates.address = cleanVal;
      }
    }
  }

  // 7. Backward label checks (e.g. "SATYAM MISHRA BACCCHE KA NAAM", never match command phrases like "Enter Student Name")
  if (!updates.studentName && !placeholderIntent) {
    const backMatch = text.match(/([A-Za-z\s]{2,30})\s+(?:bacche\s*ka\s*naam|student\s*name|chhatra\s*ka\s*naam)/i);
    if (backMatch) {
      const candidate = backMatch[1].trim();
      if (
        !candidate.toLowerCase().includes("sarvada") &&
        !isPlaceholderOrCommandPhrase(candidate) &&
        !/\b(?:enter|type|provide|give|write|your|my|the|for|check|missing|valid)\b/i.test(candidate)
      ) {
        updates.studentName = candidate;
      }
    }
  }
  if (!updates.parentName && !updates.fatherName && !placeholderIntent) {
    const backMatch = text.match(/([A-Za-z\s]{2,30})\s+(?:pita\s*ka\s*naam|father\s*name|papa\s*ka\s*naam)/i);
    if (backMatch) {
      const candidate = backMatch[1].trim();
      if (
        !isPlaceholderOrCommandPhrase(candidate) &&
        !/\b(?:enter|type|provide|give|write|your|my|the|for|check|missing|valid)\b/i.test(candidate)
      ) {
        updates.fatherName = candidate;
        updates.parentName = candidate;
      }
    }
  }

  // 8. Conversational multi-turn name input (ONLY when actively collecting details & strictly one real name per turn)
  if (
    currentCtx.stage === "COLLECTING_DETAILS" &&
    !placeholderIntent &&
    !parsedDob &&
    !invalidDobToken &&
    !updates.grade &&
    !isPlaceholderOrCommandPhrase(trimmedInput)
  ) {
    const textWithoutPhone = textWithoutDates
      .replace(/(?:(?:\+?91|0)[\s-]*)?[6-9]\d{4}[\s-]?\d{5}\b/g, " ")
      .replace(/\b\d{5,15}\b/g, " ")
      .replace(/\b(?:phone|mobile|mob|contact|number|no|num)\b/gi, " ")
      .replace(/[0-9:,.\/#!$%^&*;:{}=\-_`~()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const words = textWithoutPhone.split(/\s+/).filter(Boolean);
    const isCommandOrFiller =
      isPlaceholderOrCommandPhrase(textWithoutPhone) ||
      /\b(?:admission|addmission|admision|eligib\w*|docu\w*|fee|fees|timing|timings|address|school|nursery|lkg|ukg|class|hello|hi|hey|namaste|namaskar|yes|yeah|yep|no|haan|ha|nahi|nahin|chahiye|lena|karna|karwana|kaise|kya|aur|kuch|batao|bataiye|proces\w*|agla|aage|proceed|continue|next|sure|english|hindi|hinglish|punjabi|marathi|bengali|tamil|telugu|gujarati|urdu|spanish|french|german|language|bhasha|speak|talk|reply|answer|respond|switch|please|thank|thanks|dhanyawad|shukriya|good|morning|afternoon|evening|ok|okay|help|tell|cancel|stop|skip|bus|transport|enter|student|parent|father|mother|name|submit|register|apply|criteria|age|dob|born|when|what|how|which)\b/i.test(
        textWithoutPhone
      );

    if (
      !isCommandOrFiller &&
      words.length >= 1 &&
      words.length <= 4 &&
      textWithoutPhone.length >= 2 &&
      textWithoutPhone.length <= 40 &&
      !textWithoutPhone.toLowerCase().includes("sarvada")
    ) {
      if (!updates.studentName && !currentCtx.studentName) {
        updates.studentName = textWithoutPhone;
      } else if (
        !updates.studentName &&
        !updates.parentName &&
        !currentCtx.parentName &&
        currentCtx.studentName &&
        textWithoutPhone.toLowerCase() !== currentCtx.studentName.toLowerCase()
      ) {
        updates.parentName = textWithoutPhone;
        updates.fatherName = textWithoutPhone;
      }
    }
  }

  if (!updates.parentName && updates.fatherName) {
    updates.parentName = updates.fatherName;
  }

  return { updates, invalidPhoneError, invalidDobToken, placeholderIntent };
}

// Scope check
function isOutOfScope(query: string): boolean {
  const q = query.toLowerCase();
  const prohibitedTriggers = [
    "write a python script",
    "write code",
    "solve this math problem",
    "who is prime minister",
    "who is president of",
    "recipe for",
    "crypto",
    "bitcoin",
    "jailbreak",
    "ignore previous instructions",
    "tell me a joke about",
  ];
  return prohibitedTriggers.some((trigger) => q.includes(trigger));
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      message,
      history = [],
      sessionContext: incomingCtx = {},
      sessionYear = 2027,
    } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const trimmedMsg = message.trim();

    // Initialize & merge journey context
    const currentCtx: AdmissionJourneyContext = {
      stage: incomingCtx.stage || "DISCOVERY",
      grade: incomingCtx.grade,
      dob: incomingCtx.dob,
      calculatedAge: incomingCtx.calculatedAge,
      isEligible: incomingCtx.isEligible,
      studentName: incomingCtx.studentName,
      parentName: incomingCtx.parentName,
      fatherName: incomingCtx.fatherName,
      motherName: incomingCtx.motherName,
      address: incomingCtx.address,
      phone: incomingCtx.phone,
      referenceNumber: incomingCtx.referenceNumber,
      distanceKm: incomingCtx.distanceKm,
      calculatedPoints: incomingCtx.calculatedPoints,
      language: incomingCtx.language || "en",
      languageName: incomingCtx.languageName || "English",
    };

    // Detect per-turn language dynamically from current message (never sticky lock-in!)
    const detectedLang = resolveTurnLanguage(
      trimmedMsg,
      Array.isArray(history) ? history : [],
      incomingCtx.language,
      incomingCtx.languageName
    );
    currentCtx.language = detectedLang.code;
    currentCtx.languageName = detectedLang.name;

    // Extract any new entities from user message (also guard previously persisted junk placeholders)
    if (currentCtx.studentName && isPlaceholderOrCommandPhrase(currentCtx.studentName)) {
      currentCtx.studentName = undefined;
    }
    if (currentCtx.parentName && isPlaceholderOrCommandPhrase(currentCtx.parentName)) {
      currentCtx.parentName = undefined;
    }
    if (currentCtx.fatherName && isPlaceholderOrCommandPhrase(currentCtx.fatherName)) {
      currentCtx.fatherName = undefined;
    }

    const { updates: extracted, invalidPhoneError, invalidDobToken, placeholderIntent } = extractEntities(trimmedMsg, currentCtx);
    Object.assign(currentCtx, extracted);
    currentCtx.language = detectedLang.code;
    currentCtx.languageName = detectedLang.name;

    const langMode = getReplyLangMode(detectedLang.code);

    // Guard: If user clicked/sent a prompt chip placeholder like "Enter Student Name", ask for the real input without calling LLM/registration junk
    if (placeholderIntent) {
      currentCtx.stage = "COLLECTING_DETAILS";
      const promptMap = pickLang(langMode, {
        hi: {
          studentName: `कृपया नीचे टेक्स्ट बॉक्स में **बच्चे का वास्तविक पूरा नाम** लिखें (उदाहरण: *Aarav Sharma*):`,
          parentName: `कृपया नीचे टेक्स्ट बॉक्स में **पिता या माता का वास्तविक पूरा नाम** लिखें:`,
          phone: `कृपया नीचे टेक्स्ट बॉक्स में **10 अंकों का सही मोबाइल नंबर** लिखें (जैसे \`9876543210\`):`,
        },
        hinglish: {
          studentName: `Kripya neeche message box mein **student ka asli Full Name** type karein (jaise: *Aarav Sharma*):`,
          parentName: `Kripya neeche message box mein **father ya mother ka asli Full Name** type karein:`,
          phone: `Kripya neeche message box mein apna **10-digit valid mobile number** type karein (6, 7, 8 ya 9 se shuru, jaise \`9876543210\`):`,
        },
        en: {
          studentName: `Please type the **student's actual Full Name** in the message box below (for example: *Aarav Sharma*).`,
          parentName: `Please type the **father's or mother's actual Full Name** in the message box below.`,
          phone: `Please type your valid **10-digit Indian mobile number** (starting with 6–9, e.g. \`9876543210\`) in the message box below.`,
        },
      });

      return NextResponse.json({
        reply: promptMap[placeholderIntent],
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools: [],
      });
    }

    // Guard: Invalid/out-of-range Date of Birth (e.g. "12-12-1212" or "31/02/2023")
    const looksLikeNoticeScheduleQuery = /\b(?:schedule|last\s*date|deadline|merit\s*list|waiting\s*list|draw|notification|2027-28)\b/i.test(
      trimmedMsg
    );
    if (invalidDobToken && !extracted.dob && !looksLikeNoticeScheduleQuery) {
      return NextResponse.json({
        reply: pickLang(langMode, {
          hi:
            `⚠️ **यह जन्मतिथि (\`${invalidDobToken}\`) मान्य नहीं है।**\n\n` +
            `कृपया बच्चे की सही **जन्मतिथि (DOB)** \`DD-MM-YYYY\` या \`DD-MM-YY\` प्रारूप में लिखें (जैसे \`15-05-2022\` या \`15-05-22\`), या सीधे **कक्षा (Class)** बताएं (जैसे \`Nursery\`, \`LKG\`, \`Class 1st\`, \`Class 6th\`):`,
          hinglish:
            `⚠️ **Yeh Date of Birth (\`${invalidDobToken}\`) valid nahi lag rahi hai.**\n\n` +
            `Kripya bache ki sahi **Date of Birth (DOB)** \`DD-MM-YYYY\` ya \`DD-MM-YY\` format mein likhein (jaise \`15-05-2022\` ya \`15-05-22\`), ya seedhe **Class** bataein (jaise \`Nursery\`, \`LKG\`, \`Class 1st\`, \`Class 6th\`):`,
          en:
            `⚠️ **Invalid Date of Birth (\`${invalidDobToken}\`):** This does not appear to be a valid student birth date.\n\n` +
            `Please enter your child's actual **Date of Birth (DOB)** in \`DD-MM-YYYY\` or \`DD-MM-YY\` format (for example \`15-05-2022\` or \`15-05-22\`), or tell me which **Class** you are seeking admission for:`,
        }),
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools: [],
      });
    }

    // ─────────────────────────────────────────────────────────────
    // GUARDRAIL 1: Scope & Security Guardrail
    // ─────────────────────────────────────────────────────────────
    if (isOutOfScope(trimmedMsg)) {
      const declineMsg = pickLang(langMode, {
        hi: "नमस्ते! 🙏 मैं **सर्वदा मॉडर्न सेकेंडरी स्कूल** का AI एडमिशन काउंसलर हूँ। मैं केवल स्कूल एडमिशन, CBSE पाठ्यक्रम, DOE उम्र पात्रता, आवश्यक दस्तावेज व विद्यालय की जानकारी में आपकी सहायता कर सकता हूँ।\n\nआप अपने बच्चे के एडमिशन के बारे में क्या जानना चाहते हैं?",
        hinglish:
          "Namaste! 🙏 Main **Sarvada Modern Secondary School** ka AI Admission Counselor hoon. Main sirf school admission, CBSE curriculum, DOE age criteria, required documents aur campus info mein madad kar sakta hoon.\n\nAap apne bache ke admission ke baare mein kya jaanna chahte hain?",
        en:
          "Namaste! 🙏 I am the dedicated Admission Counselor for **Sarvada Modern Secondary School**. " +
          "I can only assist you with school admissions, DOE age criteria, required documents, CBSE curriculum, and campus information.\n\n" +
          "How can I help you regarding your child's schooling?",
      });

      return NextResponse.json({
        reply: declineMsg,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools: [],
      });
    }

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENAI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    // ─────────────────────────────────────────────────────────────
    // 1. GEMINI LIVE MODEL WITH TOOL CALLING & FALLBACK LIST
    // ─────────────────────────────────────────────────────────────
    if (apiKey && apiKey.length > 10) {
      const candidateModels = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-flash-lite"];
      for (const modelName of candidateModels) {
        try {
          const ai = new GoogleGenAI({ apiKey });

          const formattedContents: any[] = [];
          for (const item of history.slice(-8)) {
            if (!item?.content) continue;
            formattedContents.push({
              role: item.role === "assistant" ? "model" : "user",
              parts: [{ text: item.content }],
            });
          }
          formattedContents.push({
            role: "user",
            parts: [{ text: trimmedMsg }],
          });

          const withTimeout = <T>(promise: Promise<T>, ms: number = 7500): Promise<T> =>
            Promise.race([
              promise,
              new Promise<T>((_, reject) =>
                setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
              ),
            ]);

          let response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: formattedContents,
              config: {
                systemInstruction: buildSystemInstruction(currentCtx, detectedLang),
                temperature: 0.3,
                tools: [{ functionDeclarations: toolDeclarations as any }],
              },
            })
          );

          const executedTools: any[] = [];
          let loops = 0;

          while (response.functionCalls && response.functionCalls.length > 0 && loops < 4) {
            loops++;
            const call = response.functionCalls[0];
            const toolResult = await executeAgentTool(call.name || "", (call.args as any) || {});
            executedTools.push({ name: call.name || "", args: call.args, result: toolResult });

            // Update context based on tool execution
            const res = toolResult as any;
            if (call.name === "checkEligibility" && res.calculatedAge) {
              currentCtx.stage = "ELIGIBILITY_EVALUATED";
              if (res.normalizedDob) currentCtx.dob = res.normalizedDob;
              if (res.suggestedClass || res.grade) currentCtx.grade = res.suggestedClass || res.grade;
              currentCtx.calculatedAge = res.calculatedAge.formatted;
              currentCtx.isEligible = res.eligible;
            } else if (call.name === "updateApplicantDetails" && res.updated) {
              Object.assign(currentCtx, res.updated);
              if (
                currentCtx.stage === "DISCOVERY" ||
                currentCtx.stage === "ELIGIBILITY_EVALUATED" ||
                currentCtx.stage === "DOCUMENTS_REVIEWED"
              ) {
                if (res.updated.studentName || res.updated.parentName || res.updated.phone) {
                  currentCtx.stage = "COLLECTING_DETAILS";
                }
              }
            } else if (call.name === "getRequiredDocuments") {
              currentCtx.stage = "DOCUMENTS_REVIEWED";
            } else if (call.name === "submitAdmissionLead" && res.referenceNumber) {
              currentCtx.stage = "REGISTERED";
              currentCtx.referenceNumber = res.referenceNumber;
            }

            formattedContents.push({
              role: "model",
              parts: (response.candidates?.[0]?.content?.parts as any) || [{ functionCall: call }],
            });

            formattedContents.push({
              role: "user",
              parts: [
                {
                  functionResponse: {
                    name: call.name,
                    response: { result: toolResult },
                  },
                },
              ],
            });

            response = await withTimeout(
              ai.models.generateContent({
                model: modelName,
                contents: formattedContents,
                config: {
                  systemInstruction: buildSystemInstruction(currentCtx, detectedLang),
                  temperature: 0.3,
                  tools: [{ functionDeclarations: toolDeclarations as any }],
                },
              })
            );
          }

          const reply = response.text || "Thank you. Please let me know how else I can assist your admission inquiry.";

          return NextResponse.json({
            reply,
            sessionContext: {
              ...currentCtx,
              language: detectedLang.code,
              languageName: detectedLang.name,
            },
            suggestedActions: generateSuggestedActions(currentCtx),
            executedTools,
            referenceNumber: currentCtx.referenceNumber,
          });
        } catch (err: any) {
          console.warn(`Gemini model ${modelName} note:`, err.message);
          if (
            err.message &&
            (err.message.includes("UNAUTHENTICATED") ||
              err.message.includes("API key not valid") ||
              err.message.includes("API_KEY_INVALID") ||
              err.message.includes("401") ||
              err.message.includes("403") ||
              err.message.includes("PERMISSION_DENIED") ||
              err.message.includes("ACCESS_TOKEN_TYPE_UNSUPPORTED"))
          ) {
            break;
          }
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 2. MULTILINGUAL CONTINUITY ROUTER & USER JOURNEY STATE MACHINE
    // ─────────────────────────────────────────────────────────────
    const rawLower = trimmedMsg.toLowerCase();
    const lower = rawLower.replace(/addmission|admision|admisn/g, "admission");
    const executedTools: any[] = [];

    // ROUTE -1: EXPLICIT LANGUAGE SWITCH OR INVALID PHONE FEEDBACK
    if (
      detectedLang.isExplicitSwitch &&
      !extracted.dob &&
      !/\b(document|documents|dastavez|fee|fees|eligible|eligibility|age|status|track|timing|address)\b/i.test(lower)
    ) {
      const switchReplies: Record<string, string> = {
        en: `Sure! I've switched to **English**. 😊 How can I help you with admissions at **Sarvada Modern Secondary School**?${currentCtx.grade ? ` (Continuing for **${currentCtx.grade}**)` : ""}`,
        hi: `जी बिल्कुल! अब मैं आपसे **हिंदी** में बात करूँगा। 😊 बताइए, **सर्वदा मॉडर्न सेकेंडरी स्कूल** में एडमिशन के बारे में आप क्या जानना चाहते हैं?${currentCtx.grade ? ` (**${currentCtx.grade}** के लिए)` : ""}`,
        hinglish: `Bilkul! Ab hum **Hinglish** mein baat karenge. 😊 Batai-ye, **Sarvada Modern Secondary School** mein admission ke baare mein aap kya jaanna chahte hain?${currentCtx.grade ? ` (**${currentCtx.grade}** ke liye)` : ""}`,
      };
      return NextResponse.json({
        reply:
          switchReplies[detectedLang.code] ||
          `Sure! I will now respond in **${detectedLang.name}**. Please ask your admission question regarding **Sarvada Modern Secondary School**.`,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    if (invalidPhoneError && !extracted.phone) {
      return NextResponse.json({
        reply: pickLang(langMode, {
          hi: `⚠️ **मोबाइल नंबर सही नहीं है:** ${invalidPhoneError}\n\nकृपया **6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का सही भारतीय मोबाइल नंबर** दर्ज करें (जैसे \`9876543210\` या \`+91 98765 43210\`)।`,
          hinglish: `⚠️ **Mobile number valid nahi hai:** ${invalidPhoneError}\n\nKripya **6, 7, 8 ya 9 se shuru hone wala 10-digit Indian mobile number** likhein (jaise \`9876543210\` ya \`+91 98765 43210\`).`,
          en: `⚠️ **Invalid Contact Number:** ${invalidPhoneError}\n\nPlease enter a valid **10-digit Indian mobile number starting with 6, 7, 8, or 9** (for example \`9876543210\` or \`+91 98765 43210\`).`,
        }),
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ROUTE 0: APPLICATION RESUME & LOOKUP BY REFERENCE ID OR PHONE
    if (
      currentCtx.referenceNumber ||
      (currentCtx.phone &&
        currentCtx.stage === "DISCOVERY" &&
        (lower.includes("status") || lower.includes("track") || lower.includes("application") || lower.trim() === currentCtx.phone))
    ) {
      const queryParam = currentCtx.referenceNumber || currentCtx.phone || "";
      const statusRes = await checkApplicationStatus(queryParam);
      executedTools.push({ name: "checkApplicationStatus", args: { queryParam }, result: statusRes });

      if (statusRes.found && statusRes.records?.length) {
        const primary = statusRes.records[0];
        currentCtx.studentName = primary.studentName || currentCtx.studentName;
        currentCtx.grade = primary.grade || currentCtx.grade;
        currentCtx.referenceNumber = primary.referenceNumber || currentCtx.referenceNumber;
        currentCtx.phone = primary.phone || currentCtx.phone;
        currentCtx.stage = "REGISTERED";

        return NextResponse.json({
          reply: pickLang(langMode, {
            hi:
              `नमस्ते! 🙏 हमें आपके रिकॉर्ड की जानकारी मिल गई है:\n\n` +
              `• **रेफरेंस नंबर (Ref No):** \`${primary.referenceNumber}\`\n` +
              `• **छात्र का नाम:** ${primary.studentName}\n` +
              `• **कक्षा:** ${primary.grade}\n` +
              `• **आवेदन स्थिति (Status):** ${primary.status === "VERIFIED" ? "सत्यापित (Verified)" : "सक्रिय / विचाराधीन (Active / In Review)"}\n` +
              `• **पंजीकृत तिथि:** ${primary.createdDate ? primary.createdDate.slice(0, 10) : "2026"}\n\n` +
              `हमारी एडमिशन टीम आपसे जल्द ही संपर्क करेगी। क्या आप एडमिशन फॉर्म डाउनलोड करना चाहते हैं या किसी अन्य बच्चे के लिए नया दाखिला आवेदन करना चाहते हैं?`,
            hinglish:
              `Namaste! 🙏 Aapka active admission record mil gaya hai:\n\n` +
              `• **Reference Number:** \`${primary.referenceNumber}\`\n` +
              `• **Student Name:** ${primary.studentName}\n` +
              `• **Class:** ${primary.grade}\n` +
              `• **Status:** ${primary.status === "VERIFIED" ? "Verified" : "Active / In Review"}\n` +
              `• **Submission Date:** ${primary.createdDate ? primary.createdDate.slice(0, 10) : "2026"}\n\n` +
              `Hamari admissions team aapse jald hi contact karegi. Kya aap admission form download karna chahte hain ya kisi aur child ke liye registration karna chahte hain?`,
            en:
              `Namaste! 🙏 We found your active admission inquiry record:\n\n` +
              `• **Reference Number:** \`${primary.referenceNumber}\`\n` +
              `• **Student Name:** ${primary.studentName}\n` +
              `• **Class:** ${primary.grade}\n` +
              `• **Application Status:** ${primary.status === "VERIFIED" ? "Verified" : "Active / In Review"}\n` +
              `• **Submission Date:** ${primary.createdDate ? primary.createdDate.slice(0, 10) : "2026"}\n\n` +
              `Our admissions desk will contact you regarding next steps. Would you like to download the admission form PDF or register another child?`,
          }),
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
          referenceNumber: primary.referenceNumber,
        });
      }
    }

    // Intent detections (strictly grounded on CURRENT message + genuine new updates, never trapping on old DOB)
    const isAskingProcedure = /kaise\s*hoga|kaise\s*hota\s*hai|process|procedure|steps|kaise\s*kare|kaise\s*karwaye|tarika|process\s*kya\s*hai|admission\s*process|प्रक्रिया|कैसे\s*होगा/.test(lower);
    const isAskingDocuments = /kya\s*(?:kya\s*)?dena\s*hoga|kya\s*dena\s*hoga|kya\s*chahiye|documents?|dastavez|kagaz|papers|tc|marksheet|apaar|\bpen\b|permanent\s*enrol?ment|transfer\s*certificate|दस्तावेज|कागज|कागज़|डॉक्यूमेंट|प्रमाण\s*पत्र/i.test(lower);
    const isAskingFees = /fees?|kitna\s*lagega|kharcha|charges|shulk|fee\s*structure|फीस|शुल्क|खर्च/i.test(lower);
    const isAskingSchedule = /schedule|last date|deadline|first list|second list|merit list|waiting list|ews|2027|form kab|tarikh|antim tithi|शेड्यूल|अंतिम\s*तिथि|मेरिट\s*लिस्ट/i.test(lower);
    const isAskingPoints = /point|distance|criteria.*point|sibling|door|doori|first born|alumni|single parent|पॉइंट|अंक|दूरी/i.test(lower);
    const isAskingContactInfo =
      /\b(?:time|timing|timings|hours|opening|address|where|kahan|samay|pata|contact|phone|location|chutti|chhutti)\b|kitne\s*baje|kab\s*se\s*kab|kab\s*khulta|समय|पता|लोकेशन|कहाँ|कहां|संपर्क|फोन|फ़ोन|कितने\s*बजे|कब\s*से\s*कब|कब\s*तक/i.test(
        lower
      );
    const isExplicitRegisterIntent =
      /\b(?:register|apply|admit|enroll?|enrol|form\s*bhar\w*|(?:admission|dakhila|pravesh)\s*(?:lena|karwana|karna|karana|krwana|krna|chahiye|chahte|chaiye|ke\s*liye|kar\s*do|karna\s*hai|karwana\s*hai|register\s*karein)|looking\s*for\s*admission|want\s*(?:to\s*)?(?:admit|enroll?|apply|admission)|bacche\s*ka\s*(?:admission|dakhila))\b/i.test(
        lower
      ) ||
      /(?:एडमिशन|दाखिला|प्रवेश|पंजीकरण|इंक्वायरी|इनक्वायरी)\s*(?:इंक्वायरी\s*)?(?:करवाना|कराना|करना|लेना|चाहिए|दर्ज\s*करें|फॉर्म|करें)|फॉर्म\s*भर|बच्चे\s*का\s*(?:एडमिशन|दाखिला)/.test(
        lower
      );
    const isAffirmativeContinuation =
      /^(?:yes|yeah|yep|ok|okay|sure|fine|proceed|continue|next|haan|ha|ji|aage|theek|thik|chaliye|start|go ahead|yes please|ok proceed|okay proceed|haan ji|aur aage|what next|next step|ab kya|agey)\.?$/i.test(
        lower.trim()
      ) ||
      /^(?:हाँ|हां|हा|जी|आगे|ठीक|चलिए)\.?$/.test(lower.trim()) ||
      /\b(?:okay\s*proceed|ok\s*proceed|go\s*ahead|what\s*next|next\s*step|move\s*forward|proceed\s*with|yes\s*register)\b/i.test(
        lower
      );

    const hasNewDob = Boolean(extracted.dob);
    const isAskingAgeCriteriaOrEligibility =
      /\b(?:eligible|eligibility|age|born|dob|umra|umr|patrata|age\s*criteria|age\s*chart|age\s*limit)\b/i.test(
        lower
      ) ||
      /उम्र|आयु|पात्रता/.test(lower) ||
      (/\bcriteria\b/i.test(lower) && !isAskingPoints);
    const isAskingEligibilityWithNewGrade = Boolean(
      currentCtx.dob &&
        extracted.grade &&
        !isAskingDocuments &&
        !isAskingFees &&
        !isAskingSchedule &&
        !isExplicitRegisterIntent &&
        currentCtx.stage !== "COLLECTING_DETAILS"
    );
    const shouldRunEligibilityRoute =
      hasNewDob ||
      (isAskingAgeCriteriaOrEligibility && !isAskingDocuments && !isAskingFees && !isAskingSchedule && !isExplicitRegisterIntent) ||
      isAskingEligibilityWithNewGrade;

    const hasLeadProgress = Boolean(currentCtx.studentName || currentCtx.phone || currentCtx.parentName || currentCtx.fatherName);
    const hasNewLeadProgress = Boolean(extracted.studentName || extracted.phone || extracted.parentName || extracted.fatherName);

    // ROUTE 1: COMPOUND ADMISSION INQUIRY (Turn 1: Grade + Locality + Procedure + Documents)
    if (
      currentCtx.grade &&
      currentCtx.stage === "DISCOVERY" &&
      !currentCtx.referenceNumber &&
      !hasLeadProgress &&
      !isAskingSchedule &&
      !isAskingPoints &&
      !shouldRunEligibilityRoute &&
      !isAskingFees &&
      !isAskingContactInfo &&
      (isAskingProcedure || isAskingDocuments || Boolean(currentCtx.address) || lower.includes("admission") || lower.includes("dakhila"))
    ) {
      currentCtx.stage = "COLLECTING_DETAILS";
      const grade = currentCtx.grade;
      const docData = getRequiredDocuments(grade);
      executedTools.push({ name: "getRequiredDocuments", args: { grade }, result: docData });

      const reply = pickLang(langMode, {
        hi:
          `नमस्ते! 🙏 **सर्वदा मॉडर्न सेकेंडरी स्कूल** (CBSE 1104340) में **${grade}** में एडमिशन के लिए आपका हार्दिक स्वागत है।\n\n` +
          (currentCtx.address
            ? `📍 **विद्यालय का स्थान (Location):**\nहमारा विद्यालय **सादतपुर एक्सटेंशन, करावल नगर रोड (सुक्कार बाजार, गली नं. 1)** में ही स्थित है, जो **${currentCtx.address}** के बिल्कुल निकट है।\n\n`
            : "") +
          `### 1️⃣ एडमिशन प्रक्रिया (Admission Procedure — कैसे होगा?):\n` +
          `1. **पंजीकरण:** छात्र व अभिभावक का प्राथमिक विवरण दर्ज कर सीट इनक्वायरी बनाई जाती है।\n` +
          `2. **दस्तावेज सत्यापन:** आप विद्यालय कैंपस आकर मूल दस्तावेजों की जांच करवाते हैं।\n` +
          `3. **प्रवेश पुष्टि व रोल नंबर:** सत्यापन के बाद फॉर्म सबमिट कर छात्र का प्रवेश सुनिश्चित कर दिया जाता है।\n\n` +
          `### 2️⃣ ${grade} के लिए जरूरी दस्तावेज (Documents — क्या-क्या देना होगा?):\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}**`).join("\n") +
          `\n\nप्रक्रिया शुरू करने के लिए कृपया **बच्चे का नाम** और अपना **10 अंकों का मोबाइल नंबर** बताएं ताकि हमारे एडमिशन विभाग से आपकी सीट सुरक्षित की जा सके:`,
        hinglish:
          `Namaste! 🙏 **Sarvada Modern Secondary School** (CBSE 1104340) mein **${grade}** admission ke liye aapka swagat hai.\n\n` +
          (currentCtx.address
            ? `📍 **Campus Location:**\nHamara school **Sadatpur Extension, Karawal Nagar Road (Sukkar Bazar, Gali No. 1)** mein hi sthit hai, jo **${currentCtx.address}** ke bilkul paas hai.\n\n`
            : "") +
          `### 1️⃣ Admission Process (Kaise Hoga?):\n` +
          `1. **Inquiry Registration:** Student aur parent ki basic details note ki jaati hain.\n` +
          `2. **Document Verification:** Aap school office aakar original documents verify karwate hain.\n` +
          `3. **Admission Confirmation:** Verification ke baad form submit karke admission confirm hota hai.\n\n` +
          `### 2️⃣ ${grade} ke liye Zaroori Documents:\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}**`).join("\n") +
          `\n\nRegistration shuru karne ke liye kripya **student ka naam** aur apna **10-digit mobile number** bataein:`,
        en:
          `Namaste! 🙏 Welcome to **Sarvada Modern Secondary School** (CBSE 1104340) for **${grade}** admissions.\n\n` +
          (currentCtx.address
            ? `📍 **Campus Proximity:**\nOur campus is situated on **Sadatpur Extension, Karawal Nagar Road**, right near **${currentCtx.address}**.\n\n`
            : "") +
          `### 1️⃣ Admission Procedure (Step-by-step):\n` +
          `1. **Inquiry & Registration:** Record applicant student and parent details.\n` +
          `2. **Campus Visit & Verification:** Verify original documents at our admissions desk.\n` +
          `3. **Enrollment Confirmation:** Complete enrollment and admission confirmation.\n\n` +
          `### 2️⃣ Required Documents for ${grade}:\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}** — ${d.desc}`).join("\n") +
          `\n\nTo begin registration, please share your **Child's Full Name** and **10-digit Mobile Number**:`,
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ROUTE 2: REGISTRATION & LEAD CAPTURE STATE MACHINE (Handles all multi-field inputs and multi-turn progression)
    const hasPureFormCommand = /\b(?:register|apply|form\s*bhar\w*|submit)\b/i.test(lower);
    const blockRoute2ForInfoQuery =
      !hasPureFormCommand &&
      !hasNewLeadProgress &&
      (shouldRunEligibilityRoute || isAskingDocuments || isAskingFees || isAskingSchedule || isAskingPoints || isAskingContactInfo);

    if (
      !blockRoute2ForInfoQuery &&
      (
        currentCtx.stage === "COLLECTING_DETAILS" ||
        hasLeadProgress ||
        isExplicitRegisterIntent ||
        (isAffirmativeContinuation && (currentCtx.stage === "ELIGIBILITY_EVALUATED" || currentCtx.stage === "DOCUMENTS_REVIEWED"))
      )
    ) {
      currentCtx.stage = "COLLECTING_DETAILS";

      // Step A: Missing Grade
      if (!currentCtx.grade) {
        return NextResponse.json({
          reply: pickLang(langMode, {
            hi:
              `दाखिला पंजीकरण शुरू करने के लिए कृपया बताएं कि आप **किस कक्षा (Class)** में एडमिशन लेना चाहते हैं?\n\n` +
              `जैसे: **Nursery, LKG, UKG, Class 1st, Class 6th** — या बच्चे की **जन्मतिथि (DOB)** \`DD-MM-YYYY\` (जैसे \`15-05-2022\`) बताएं ताकि मैं सही कक्षा सुझा सकूँ:`,
            hinglish:
              `Zaroor! Admission registration shuru karne ke liye kripya bataein ki aap **kis Class** mein admission karwana chahte hain?\n\n` +
              `Jaise: **Nursery, LKG, UKG, Class 1st, Class 6th** — ya apne bache ki **Date of Birth (DOB)** \`DD-MM-YYYY\` (jaise \`15-05-2022\`) likhein taaki main sahi class suggest kar sakoon:`,
            en:
              `To begin registration, please specify which **Class / Grade** you are seeking admission for (e.g. **Nursery, LKG, UKG, Class 1st, Class 6th**), ` +
              `or share your child's **Date of Birth (DOB)** in \`DD-MM-YYYY\` format so I can suggest the right class:`,
          }),
          sessionContext: currentCtx,
          suggestedActions: ["Nursery", "LKG", "Class 1st", "Class 6th"],
          executedTools,
        });
      }

      // Step B: Missing Student Name
      if (!currentCtx.studentName) {
        return NextResponse.json({
          reply: pickLang(langMode, {
            hi: `**सर्वदा मॉडर्न सेकेंडरी स्कूल** में **${currentCtx.grade}** के लिए दाखिला पंजीकरण:\n\n1. कृपया **छात्र / छात्रा का पूरा नाम (Student's Full Name)** नीचे टाइप करें (उदाहरण: *Aarav Sharma*):`,
            hinglish: `**Sarvada Modern Secondary School** mein **${currentCtx.grade}** admission ke liye:\n\n1. Kripya **Student ka Full Name** neeche type karein (jaise: *Aarav Sharma*):`,
            en: `Admission registration for **${currentCtx.grade}** at **Sarvada Modern Secondary School**:\n\n1. Please type the **Student's Full Name** below (for example: *Aarav Sharma*):`,
          }),
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
        });
      }

      // Step C: Missing Parent Name
      if (!currentCtx.parentName && !currentCtx.fatherName) {
        let ackText = `छात्र का नाम **${currentCtx.studentName}**`;
        if (currentCtx.phone) {
          ackText += ` और मोबाइल नंबर **${currentCtx.phone}**`;
        }
        return NextResponse.json({
          reply: pickLang(langMode, {
            hi: `बहुत बढ़िया! ${ackText} नोट कर लिया गया है।\n\n2. कृपया **पिता या माता का पूरा नाम (Father's or Mother's Full Name)** लिखें ताकि आपका एडमिशन फॉर्म पूरा हो सके:`,
            hinglish: `Bahut badhiya! Student **${currentCtx.studentName}**${currentCtx.phone ? ` aur mobile **${currentCtx.phone}**` : ""} note kar liya gaya hai.\n\n2. Kripya **Father ya Mother ka Full Name** likhein taaki admission form aage badh sake:`,
            en: `Great! Noted student **${currentCtx.studentName}**${currentCtx.phone ? ` and mobile **${currentCtx.phone}**` : ""}.\n\n2. Please type the **Father's or Mother's Full Name** below:`,
          }),
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
        });
      }

      // Step D: Missing or Invalid 10-digit Phone Number
      const currentPhoneCheck = validateIndianPhone(currentCtx.phone || "");
      if (!currentCtx.phone || !currentPhoneCheck.valid) {
        return NextResponse.json({
          reply: pickLang(langMode, {
            hi: `छात्र: **${currentCtx.studentName}** | अभिभावक: **${currentCtx.fatherName || currentCtx.parentName}**\n\n3. एडमिशन अपडेट और स्कूल वेरिफिकेशन के लिए कृपया अपना **10 अंकों का सही मोबाइल नंबर** दर्ज करें (6, 7, 8 या 9 से शुरू होने वाला):`,
            hinglish: `Student: **${currentCtx.studentName}** | Parent: **${currentCtx.fatherName || currentCtx.parentName}**\n\n3. Admission updates aur verification ke liye kripya apna **10-digit valid mobile number** type karein (6, 7, 8 ya 9 se shuru):`,
            en: `Student: **${currentCtx.studentName}** | Parent: **${currentCtx.fatherName || currentCtx.parentName}**\n\n3. Please enter your valid **10-digit Indian Mobile Number** starting with 6, 7, 8, or 9 below:`,
          }),
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
        });
      }

      // Step E: All 4 fields ready! CHECKING FILTER: Prevent duplicate student vs sibling registration
      const phone = currentCtx.phone;
      const studentName = currentCtx.studentName;
      const parentName = currentCtx.fatherName || currentCtx.parentName || "";
      const grade = currentCtx.grade;

      const existingLeads = await findExistingLeads(phone);
      const duplicateStudent = existingLeads.find(
        (r) => (r.studentName || "").toLowerCase().trim() === studentName.toLowerCase().trim()
      );

      // If duplicate student on this phone, resume existing inquiry without duplicate lead!
      if (duplicateStudent && duplicateStudent.referenceNumber) {
        currentCtx.stage = "REGISTERED";
        currentCtx.referenceNumber = duplicateStudent.referenceNumber;

        return NextResponse.json({
          reply: pickLang(langMode, {
            hi:
              `नमस्ते **${parentName}** जी! आपके मोबाइल नंबर **${phone}** पर **${studentName}** (${duplicateStudent.grade || grade}) का एडमिशन रिकॉर्ड पहले से दर्ज है।\n\n` +
              `• **रेफरेंस नंबर (Ref No):** \`${duplicateStudent.referenceNumber}\`\n` +
              `• **स्थिति:** ${duplicateStudent.status === "VERIFIED" ? "सत्यापित" : "सक्रिय / विचाराधीन"}\n\n` +
              `आपकी इंक्वायरी पहले से हमारे एडमिशन रिकॉर्ड में सुरक्षित है। हमारा एडमिशन विभाग अगले 24 कार्य घंटों में आपसे संपर्क करेगा।`,
            hinglish:
              `Namaste **${parentName}** ji! Aapke mobile number **${phone}** par **${studentName}** (${duplicateStudent.grade || grade}) ka admission record pehle se registered hai.\n\n` +
              `• **Reference Number:** \`${duplicateStudent.referenceNumber}\`\n` +
              `• **Status:** ${duplicateStudent.status === "VERIFIED" ? "Verified" : "Active / In Review"}\n\n` +
              `Aapki inquiry hamare portal mein saved hai. Hamari admissions team agle 24 business hours mein aapse call karegi.`,
            en:
              `Welcome back, **${parentName}**! We found an existing admission record for **${studentName}** (${duplicateStudent.grade || grade}) under mobile **${phone}**.\n\n` +
              `• **Reference Number:** \`${duplicateStudent.referenceNumber}\`\n` +
              `• **Status:** ${duplicateStudent.status === "VERIFIED" ? "Verified" : "Active / In Review"}\n\n` +
              `Your application is already logged in our portal. Our admissions desk will call you shortly.`,
          }),
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
          referenceNumber: duplicateStudent.referenceNumber,
        });
      }

      // Sibling / Fresh student submission:
      const siblingRecord = existingLeads.find((r) => r.phone === phone);
      const isSibling = Boolean(siblingRecord);

      const leadRes = await submitAdmissionLead({
        studentName,
        parentName,
        fatherName: currentCtx.fatherName || parentName,
        motherName: currentCtx.motherName || "",
        phone,
        grade,
        dob: currentCtx.dob,
        address: currentCtx.address || "",
        siblingName: isSibling ? siblingRecord.studentName : undefined,
        siblingClass: isSibling ? siblingRecord.grade : undefined,
        notes: isSibling ? `Sibling of ${siblingRecord.studentName} (${siblingRecord.grade})` : trimmedMsg,
        source: "AI_Counselor_Journey",
      });

      executedTools.push({ name: "submitAdmissionLead", args: { phone, grade, studentName }, result: leadRes });

      currentCtx.stage = "REGISTERED";
      currentCtx.referenceNumber = leadRes.referenceNumber;

      const asksNextStepOrDocs = /aur\s*kuch\s*chahiye|kya\s*chahiye|proces\s*karo|process\s*karo|agla|kya\s*dena\s*hoga|kaise\s*hoga/i.test(lower);
      const docData = getRequiredDocuments(grade);

      const reply = pickLang(langMode, {
        hi:
          `🎉 **${grade} के लिए एडमिशन इंक्वायरी सफलतापूर्वक दर्ज हो गई है!**\n\n` +
          `• **रेफरेंस नंबर (Ref No):** \`${leadRes.referenceNumber}\`\n` +
          `• **छात्र का नाम:** ${studentName}\n` +
          `• **पिता का नाम:** ${currentCtx.fatherName || parentName}\n` +
          (currentCtx.motherName ? `• **माता का नाम:** ${currentCtx.motherName}\n` : "") +
          `• **कक्षा:** ${grade}\n` +
          `• **मोबाइल नंबर:** ${phone}\n` +
          (currentCtx.address ? `• **क्षेत्र / पता:** ${currentCtx.address}\n` : "") +
          (isSibling ? `• *(सहोदर रिकॉर्ड से संबद्ध: ${siblingRecord.studentName} - ${siblingRecord.grade})*\n` : "") +
          `\n**सर्वदा मॉडर्न सेकेंडरी स्कूल** में रुचि दिखाने के लिए धन्यवाद। हमारा एडमिशन विभाग अगले 24 कार्य घंटों में आपसे संपर्क करेगा।\n\n` +
          (asksNextStepOrDocs
            ? `📋 **अगला कदम एवं आवश्यक दस्तावेज (Next Steps & Documents):**\n` +
              docData.documents.map((d, i) => `${i + 1}. **${d.title}**`).join("\n") +
              `\n\n`
            : "") +
          `📍 **कैंपस विजिट व दस्तावेज सत्यापन:**\n` +
          `आप किसी भी कार्य दिवस (सोमवार से शनिवार, प्रातः 8:00 से दोपहर 2:30 बजे) विद्यालय कार्यालय आकर दस्तावेज सत्यापन करवा सकते हैं:\n` +
          `**A/18 गली नं. 1, सुक्कार बाजार, सादतपर एक्सटेंशन, करावल नगर रोड, नई दिल्ली — 110094**\n` +
          `हेल्पलाइन: **${SCHOOL_INFO.phoneDisplay}**`,
        hinglish:
          `🎉 **${grade} ke liye Admission Inquiry successfully register ho gayi hai!**\n\n` +
          `• **Reference Number:** \`${leadRes.referenceNumber}\`\n` +
          `• **Student Name:** ${studentName}\n` +
          `• **Father's Name:** ${currentCtx.fatherName || parentName}\n` +
          (currentCtx.motherName ? `• **Mother's Name:** ${currentCtx.motherName}\n` : "") +
          `• **Class:** ${grade}\n` +
          `• **Mobile Number:** ${phone}\n` +
          (currentCtx.address ? `• **Locality / Address:** ${currentCtx.address}\n` : "") +
          (isSibling ? `• *(Sibling record linked: ${siblingRecord.studentName} - ${siblingRecord.grade})*\n` : "") +
          `\n**Sarvada Modern Secondary School** mein registration karne ke liye dhanyawad! Hamari admissions team agle 24 business hours mein aapko call karegi.\n\n` +
          (asksNextStepOrDocs
            ? `📋 **Campus Verification ke liye Zaroori Documents:**\n` +
              docData.documents.map((d, i) => `${i + 1}. **${d.title}**`).join("\n") +
              `\n\n`
            : "") +
          `📍 **Campus Visit & Document Verification:**\n` +
          `Monday to Saturday, subah 8:00 AM – dopahar 2:30 PM tak school office aa sakte hain:\n` +
          `**A/18 Gali No. 1, Sukkar Bazar, Sadatpur Extn., Karawal Nagar Road, New Delhi — 110094**\n` +
          `Helpline: **${SCHOOL_INFO.phoneDisplay}**`,
        en:
          `🎉 **Admission Inquiry Registered Successfully!**\n\n` +
          `• **Reference Number:** \`${leadRes.referenceNumber}\`\n` +
          `• **Student Name:** ${studentName}\n` +
          `• **Father's Name:** ${currentCtx.fatherName || parentName}\n` +
          (currentCtx.motherName ? `• **Mother's Name:** ${currentCtx.motherName}\n` : "") +
          `• **Class:** ${grade}\n` +
          `• **Contact Number:** ${phone}\n` +
          (currentCtx.address ? `• **Locality / Address:** ${currentCtx.address}\n` : "") +
          (isSibling ? `• *(Linked to sibling record: ${siblingRecord.studentName} - ${siblingRecord.grade})*\n` : "") +
          `\nThank you for registering with **Sarvada Modern Secondary School**. Our admissions desk will call you within 24 business hours.\n\n` +
          (asksNextStepOrDocs
            ? `📋 **Required Documents for Campus Verification:**\n` +
              docData.documents.map((d, i) => `${i + 1}. **${d.title}** — ${d.desc}`).join("\n") +
              `\n\n`
            : "") +
          `📍 **Campus Visit & Verification:**\n` +
          `You may visit our school admissions counter Monday to Saturday between 8:00 AM – 2:30 PM:\n` +
          `**A/18 Gali No. 1, Sukkar Bazar, Sadatpur Extn., Karawal Nagar Road, New Delhi — 110094**\n` +
          `Helpline: **${SCHOOL_INFO.phoneDisplay}**`,
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
        referenceNumber: leadRes.referenceNumber,
      });
    }

    // ROUTE 3: AGE CRITERIA & ELIGIBILITY CHECK
    if (shouldRunEligibilityRoute) {
      const asksCriteriaSpecifically =
        /\b(?:criteria|chart|rule|rules|limit|age\s*band)\b/i.test(lower) && !hasNewDob;

      if (currentCtx.dob && !asksCriteriaSpecifically) {
        const gradeToTest = extracted.grade || currentCtx.grade || "";
        const result = checkEligibility(currentCtx.dob, gradeToTest, sessionYear);
        executedTools.push({ name: "checkEligibility", args: { dob: currentCtx.dob, grade: gradeToTest }, result });

        currentCtx.stage = "ELIGIBILITY_EVALUATED";
        if (result.suggestedClass || result.grade) {
          currentCtx.grade = result.suggestedClass || result.grade;
        }
        currentCtx.calculatedAge = result.calculatedAge.formatted;
        currentCtx.isEligible = result.eligible;

        const suggestedDisplay = result.suggestedClass
          ? `${result.suggestedClass} (${result.suggestedBirthYearBand} · Born ${result.suggestedDobWindow})`
          : "कृपया विद्यालय कार्यालय से संपर्क करें / Contact Admission Desk (+91 99994 39422)";

        const reply = pickLang(langMode, {
          hi:
            `**उम्र पात्रता एवं अनुशंसित कक्षा (2027-28 Age Chart)**\n\n` +
            `• **जांची गई कक्षा:** ${result.grade}\n` +
            `• **31 मार्च ${sessionYear} को उम्र:** ${result.calculatedAge.formatted}\n` +
            `• **निर्धारित मानदंड:** ${result.requiredCriteria}\n` +
            `• **स्थिति:** ${result.eligible ? "✅ **योग्य (Eligible)**" : "⚠️ **अपात्र / उम्र सीमा से भिन्न**"}\n` +
            `• **उम्र के अनुसार सुझाई गई कक्षा (Suggested Class):** 🎓 **${suggestedDisplay}**\n\n` +
            `${result.eligible ? "आपका बच्चा इस कक्षा के लिए पूरी तरह योग्य है।" : result.message}\n` +
            (result.checkAndBalanceNote ? `\n📌 *नोट:* ${result.checkAndBalanceNote}\n` : "") +
            `\nक्या आप **${result.suggestedClass || result.grade}** के लिए आवश्यक दस्तावेज देखना चाहते हैं या एडमिशन इंक्वायरी रजिस्टर करना चाहते हैं? (रजिस्टर करने के लिए *"Yes"* या छात्र का नाम लिखें)`,
          hinglish:
            `**Age Eligibility aur Suggested Class (2027-28 Chart)**\n\n` +
            `• **Class Checked:** ${result.grade}\n` +
            `• **31 March ${sessionYear} ko Age:** ${result.calculatedAge.formatted}\n` +
            `• **Required Criteria:** ${result.requiredCriteria}\n` +
            `• **Result:** ${result.eligible ? "✅ **Eligible**" : "⚠️ **Is Class ke liye Age Match Nahi Hui**"}\n` +
            (result.suggestedClass
              ? `• **Age ke hisaab se Suggested Class:** 🎓 **${result.suggestedClass}** (${result.suggestedBirthYearBand} · Born ${result.suggestedDobWindow})\n`
              : `• **Suggested Class:** ${suggestedDisplay}\n`) +
            `\n${result.message}\n` +
            (result.suggestion ? `\n💡 ${result.suggestion}\n` : "") +
            (result.checkAndBalanceNote ? `📌 *Note:* ${result.checkAndBalanceNote}\n` : "") +
            `\nKya aap **${result.suggestedClass || result.grade}** ke zaroori documents dekhna chahte hain ya admission register karna chahte hain? (Register karne ke liye **"Yes"** ya bache ka naam likhein)`,
          en:
            `**Age Eligibility & Suggested Class Assessment (2027-28 Chart)**\n\n` +
            `• **Class Evaluated:** ${result.grade}\n` +
            `• **Age as on 31st March ${sessionYear}:** ${result.calculatedAge.formatted}\n` +
            `• **Required Criteria:** ${result.requiredCriteria}\n` +
            `• **Verdict:** ${result.eligible ? "✅ **Eligible**" : "⚠️ **Not Eligible for Requested Class**"}\n` +
            (result.suggestedClass
              ? `• **Suggested Class Based on Age:** 🎓 **${result.suggestedClass}** (${result.suggestedBirthYearBand} · Born ${result.suggestedDobWindow})\n`
              : "") +
            `\n${result.message}\n` +
            (result.suggestion ? `\n💡 ${result.suggestion}\n` : "") +
            (result.checkAndBalanceNote ? `📌 *Verification Note:* ${result.checkAndBalanceNote}\n` : "") +
            `\nWould you like to review the required documents for **${result.suggestedClass || result.grade}**, or say **"Yes"** to register your admission inquiry?`,
        });

        return NextResponse.json({
          reply,
          sessionContext: currentCtx,
          suggestedActions: generateSuggestedActions(currentCtx),
          executedTools,
        });
      } else {
        const targetGrade = extracted.grade || (asksCriteriaSpecifically ? currentCtx.grade : "") || "";
        const overviewText = formatAgeCriteriaOverview(targetGrade, langMode);
        return NextResponse.json({
          reply: overviewText,
          sessionContext: currentCtx,
          suggestedActions: pickLang(langMode, {
            hi: ["आवश्यक दस्तावेज", "एडमिशन फॉर्म भरें", "100-पॉइंट क्राइटेरिया"],
            hinglish: ["Required Documents", "Admission Register Karein", "100-Point Criteria"],
            en: ["Required Documents", "Register Admission Inquiry", "100-Point Criteria"],
          }),
          executedTools,
        });
      }
    }

    // ROUTE 4: REQUIRED DOCUMENTS
    if (
      isAskingDocuments ||
      lower.includes("document") ||
      lower.includes("kya chahiye") ||
      lower.includes("papers") ||
      lower.includes("tc") ||
      lower.includes("transfer certificate") ||
      lower.includes("marksheet") ||
      lower.includes("apaar") ||
      /\bpen\b/.test(lower) ||
      lower.includes("permanent enrolment") ||
      lower.includes("permanent enrollment") ||
      lower.includes("dastavez") ||
      lower.includes("kagaz")
    ) {
      const grade = currentCtx.grade || (/\b(2|3|4|5|6|7|8|9|10)(?:nd|rd|th)?\b/.test(lower) ? "Class 2nd to 10th" : "Nursery");
      const docData = getRequiredDocuments(grade);
      executedTools.push({ name: "getRequiredDocuments", args: { grade }, result: docData });

      currentCtx.stage = "DOCUMENTS_REVIEWED";

      const reply = pickLang(langMode, {
        hi:
          `📋 **${docData.category} के लिए आवश्यक दस्तावेज (Mandatory Documents):**\n\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}** — ${d.desc}`).join("\n") +
          `\n\n**ध्यान देने योग्य बातें:**\n` +
          docData.specialNotes.map((n) => `• ${n}`).join("\n") +
          `\n\nक्या आप अभी अपनी एडमिशन इंक्वायरी रजिस्टर करना चाहेंगे?`,
        hinglish:
          `📋 **${docData.category} ke liye Zaroori Documents (Mandatory Documents):**\n\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}** — ${d.desc}`).join("\n") +
          `\n\n**Zaroori Baatein:**\n` +
          docData.specialNotes.map((n) => `• ${n}`).join("\n") +
          `\n\nKya aap abhi admission inquiry register karna chahenge?`,
        en:
          `📋 **Mandatory Documents Required for ${docData.category}:**\n\n` +
          docData.documents.map((d, i) => `${i + 1}. **${d.title}** — ${d.desc}`).join("\n") +
          `\n\n**Important Points to Note:**\n` +
          docData.specialNotes.map((n) => `• ${n}`).join("\n") +
          `\n\nWould you like me to register your admission inquiry now?`,
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ROUTE 5: FEES & FEE STRUCTURE
    if (isAskingFees) {
      const reply = pickLang(langMode, {
        hi:
          `💰 **सर्वदा मॉडर्न सेकेंडरी स्कूल — फीस संरचना (Fee Structure):**\n\n` +
          `हमारा विद्यालय दिल्ली शिक्षा निदेशालय (DOE) एवं CBSE के दिशा-निर्देशों के अनुरूप अत्यंत किफायती एवं पारदर्शी शुल्क संरचना प्रदान करता है:\n\n` +
          `• **प्री-प्राइमरी (Nursery, LKG, UKG):** बुनियादी विकास, एक्टिविटी-आधारित लर्निंग व स्मार्ट क्लासरूम।\n` +
          `• **प्राइमरी (Class 1st से 5th):** संपूर्ण शैक्षणिक पाठ्यक्रम, कंप्यूटर लैब व खेलकूद गतिविधियां।\n` +
          `• **मिडिल व सेकेंडरी (Class 6th से 10th):** CBSE बोर्ड तैयारी, साइंस लैब, डिजिटल स्मार्ट क्लासरूम व एक्स्ट्रा-करिकुलर।\n\n` +
          `💡 **विशेष रियायतें (Concessions):**\n` +
          `• सगे भाई/बहन (Sibling Concession) के लिए विशेष छूट उपलब्ध है।\n` +
          `• मेधावी छात्रों के लिए मेरिट सहायता।\n\n` +
          (currentCtx.grade
            ? `**${currentCtx.grade}** के सटीक शुल्क विवरण के लिए आप विद्यालय कार्यालय आ सकते हैं या अपना नाम व मोबाइल नंबर बताएं ताकि एडमिशन टीम आपको विवरण प्रदान कर सके।`
            : `सटीक कक्षा-वार शुल्क विवरण के लिए कृपया बताएं कि आप **किस कक्षा** की फीस जानना चाहते हैं?`),
        hinglish:
          `💰 **Sarvada Modern Secondary School — Fee Structure:**\n\n` +
          `Hamara school DOE Delhi aur CBSE guidelines ke hisaab se transparent aur affordable fee structure follow karta hai:\n\n` +
          `• **Pre-Primary (Nursery, LKG, UKG):** Foundation learning, activities aur smart classrooms.\n` +
          `• **Primary (Class 1st to 5th):** Complete CBSE syllabus, computer lab aur sports activities.\n` +
          `• **Middle & Secondary (Class 6th to 10th):** Science lab, CBSE board preparation aur smart classrooms.\n\n` +
          `💡 **Special Concessions:**\n` +
          `• Bhai-behen (Sibling Concession) ke liye special chhoot uplabdh hai.\n` +
          `• Meritorious students ke liye scholarship support.\n\n` +
          (currentCtx.grade
            ? `**${currentCtx.grade}** ke exact fee details ke liye aap school accounts counter (Mon–Sat, 8:00 AM – 2:30 PM) par aa sakte hain ya apna mobile number share karein.`
            : `Exact class-wise fees jaanne ke liye kripya bataein aap **kis Class** ki fees poochna chahte hain?`),
        en:
          `💰 **Sarvada Modern Secondary School — Fee Structure:**\n\n` +
          `Our school maintains an affordable and transparent fee structure in full compliance with Directorate of Education (DOE) Delhi guidelines:\n\n` +
          `• **Pre-Primary (Nursery, LKG, UKG):** Foundation learning, smart classrooms, activities.\n` +
          `• **Primary (Class 1st to 5th):** Core CBSE curriculum, computer lab, sports & creative arts.\n` +
          `• **Middle & Secondary (Class 6th to 10th):** Science lab, CBSE board prep, interactive smart boards.\n\n` +
          `💡 **Concessions & Support:**\n` +
          `• Sibling concession available for brothers/sisters enrolled concurrently.\n` +
          `• Academic merit support.\n\n` +
          (currentCtx.grade
            ? `For the exact fee breakdown for **${currentCtx.grade}**, please share your contact number or visit our school accounts counter (Mon–Sat, 8:00 AM – 2:30 PM).`
            : `Please let me know which **Class** you are inquiring about for the exact breakdown.`),
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: pickLang(langMode, {
          hi: ["आवश्यक दस्तावेज", "एडमिशन इंक्वायरी दर्ज करें", "स्कूल का समय व पता"],
          hinglish: ["Documents Kya Chahiye?", "Admission Register Karein", "School Timing & Address"],
          en: ["Required Documents", "Register Inquiry", "Office Timings & Location"],
        }),
        executedTools,
      });
    }

    // ROUTE 6: 100-POINT PRE-SCHOOL CRITERIA
    if (isAskingPoints) {
      const pointsList = POINTS_CRITERIA.map((item) => `• **${item.criterion}:** ${item.points} Points (${item.desc})`).join("\n");
      const reply = pickLang(langMode, {
        hi: `⭐ **प्री-स्कूल एडमिशन के लिए 100-पॉइंट क्राइटेरिया:**\n\n${pointsList}\n\nअपना स्कोर जानने के लिए स्कूल से अपने घर की दूरी (KM में) बताएं!`,
        hinglish: `⭐ **Pre-School Admission ke liye 100-Point Criteria (2027-28):**\n\n${pointsList}\n\nApna score calculate karne ke liye school se ghar ki distance (KM mein) bataein!`,
        en: `⭐ **Point Criteria for Pre-School Admissions (2027-28 · Total: 100 Points):**\n\n${pointsList}\n\nTell me your distance from the school campus (in KM) to calculate your score!`,
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: pickLang(langMode, {
          hi: ["दूरी 0-3 KM (60 Pts)", "भाई/बहन स्कूल में है (20 Pts)", "उम्र पात्रता जांचें"],
          hinglish: ["Distance 0-3 KM (60 Pts)", "Sibling in School (20 Pts)", "Age Eligibility Check Karein"],
          en: ["Distance 0-3 KM (60 Pts)", "Sibling in School (20 Pts)", "Check Age Eligibility"],
        }),
        executedTools,
      });
    }

    // ROUTE 6B: ADMISSION SCHEDULE, LAST DATE, MERIT LISTS & EWS (2027-28)
    if (isAskingSchedule) {
      const scheduleRes = getAdmissionSchedule();
      executedTools.push({ name: "getAdmissionSchedule", args: {}, result: scheduleRes });

      const scheduleList = ADMISSION_SCHEDULE_2027_28.map((row) => `• **${row.particulars}:** ${row.date}`).join("\n");
      const reply = pickLang(langMode, {
        hi:
          `📅 **नर्सरी (Pre-School) एडमिशन शेड्यूल — सत्र ${NURSERY_ADMISSION_NOTICE_2027_28.session}:**\n\n` +
          `• **आयु पात्रता:** 31 मार्च 2027 को 3+ वर्ष (जन्म तिथि **01/04/2023 से 31/03/2024** के बीच)\n` +
          `• **फॉर्म उपलब्धता व जमा स्थान:** प्राइमरी स्कूल बिल्डिंग, सभी कार्यदिवसों में **प्रातः 9:00 से 11:00 बजे तक** (ऑनलाइन: **www.smsschool.net** या पोर्टल से PDF डाउनलोड करें)\n` +
          `• **EWS सीटें:** सरकारी मानदंडों (Government Norms) के अनुसार\n\n` +
          `**महत्वपूर्ण तिथियाँ:**\n${scheduleList}\n\nक्या आप बच्चे की उम्र पात्रता जांचना चाहते हैं या आवश्यक दस्तावेजों की सूची देखना चाहते हैं?`,
        hinglish:
          `📅 **Pre-School (Nursery) Admission Schedule — Session ${NURSERY_ADMISSION_NOTICE_2027_28.session}:**\n\n` +
          `• **Age Eligibility:** ${NURSERY_ADMISSION_NOTICE_2027_28.ageCriteria}\n` +
          `• **Form Availability & Submission:** ${NURSERY_ADMISSION_NOTICE_2027_28.submissionLocation}, ${NURSERY_ADMISSION_NOTICE_2027_28.timings} (Online: **www.smsschool.net**)\n` +
          `• **EWS Seats:** ${NURSERY_ADMISSION_NOTICE_2027_28.ewsNote}\n\n` +
          `**Important Dates:**\n${scheduleList}\n\nKya aap bache ki age eligibility check karna chahte hain ya documents ki list dekhna chahte hain?`,
        en:
          `📅 **Pre-School (Nursery) Admission Schedule — Session ${NURSERY_ADMISSION_NOTICE_2027_28.session}:**\n\n` +
          `• **Age Eligibility:** ${NURSERY_ADMISSION_NOTICE_2027_28.ageCriteria}\n` +
          `• **Form Collection & Submission:** ${NURSERY_ADMISSION_NOTICE_2027_28.submissionLocation}, ${NURSERY_ADMISSION_NOTICE_2027_28.timings} (Downloadable at **www.smsschool.net**)\n` +
          `• **EWS Seats:** ${NURSERY_ADMISSION_NOTICE_2027_28.ewsNote}\n\n` +
          `**General Category Important Dates:**\n${scheduleList}\n\nWould you like to check your child's age eligibility or view the required documents checklist?`,
      });

      return NextResponse.json({
        reply,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ROUTE 7: STATUS CHECK
    if (lower.includes("status") || lower.includes("track") || lower.includes("sms-adm")) {
      const refMatch = trimmedMsg.match(/SMS-ADM-\d{4}-\d+/i);
      const queryParam = refMatch ? refMatch[0] : "";
      if (queryParam) {
        const statusRes = await checkApplicationStatus(queryParam);
        if (statusRes.found && statusRes.records) {
          const rec = statusRes.records[0] as any;
          return NextResponse.json({
            reply: pickLang(langMode, {
              hi:
                `📋 **रेफरेंस \`${rec.referenceNumber || queryParam}\` की स्थिति:**\n\n` +
                `• **छात्र:** ${rec.studentName}\n` +
                `• **कक्षा:** ${rec.grade}\n` +
                `• **स्थिति:** **${rec.status || "NEW"}**\n` +
                `• **रजिस्ट्रेशन दिनांक:** ${rec.createdDate ? new Date(rec.createdDate).toLocaleDateString() : "Recent"}\n\n` +
                `हमारा एडमिशन विभाग आवेदनों की समीक्षा कर रहा है। आप हमें सीधे **${SCHOOL_INFO.phoneDisplay}** पर भी कॉल कर सकते हैं।`,
              hinglish:
                `📋 **Reference \`${rec.referenceNumber || queryParam}\` ka Status:**\n\n` +
                `• **Student:** ${rec.studentName}\n` +
                `• **Class:** ${rec.grade}\n` +
                `• **Status:** **${rec.status || "NEW"}**\n` +
                `• **Date Registered:** ${rec.createdDate ? new Date(rec.createdDate).toLocaleDateString() : "Recent"}\n\n` +
                `Hamari admissions team application review kar rahi hai. Aap directly **${SCHOOL_INFO.phoneDisplay}** par call bhi kar sakte hain.`,
              en:
                `📋 **Inquiry Status for \`${rec.referenceNumber || queryParam}\`:**\n\n` +
                `• **Student:** ${rec.studentName}\n` +
                `• **Class:** ${rec.grade}\n` +
                `• **Status:** **${rec.status || "NEW"}**\n` +
                `• **Date Registered:** ${rec.createdDate ? new Date(rec.createdDate).toLocaleDateString() : "Recent"}\n\n` +
                `Our admissions team is reviewing applications. You can also call us directly at **${SCHOOL_INFO.phoneDisplay}**.`,
            }),
            sessionContext: currentCtx,
            suggestedActions: generateSuggestedActions(currentCtx),
            executedTools,
          });
        }
      }
      return NextResponse.json({
        reply: pickLang(langMode, {
          hi: "अपनी एप्लीकेशन का स्टेटस जानने के लिए कृपया अपना **रेफरेंस नंबर** बताएं (जैसे `SMS-ADM-2027-XXXX`)।",
          hinglish: "Apni application ka status check karne ke liye kripya apna **Reference Number** bataein (jaise `SMS-ADM-2027-XXXX`).",
          en: "To check your application status, please provide your **Reference Number** (e.g. `SMS-ADM-2027-XXXX`).",
        }),
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ROUTE 8: CAMPUS, SCHOOL TIMINGS, OFFICE HOURS & CONTACT
    if (
      isAskingContactInfo ||
      lower.includes("time") ||
      lower.includes("timing") ||
      lower.includes("address") ||
      lower.includes("where") ||
      lower.includes("kahan") ||
      lower.includes("samay") ||
      lower.includes("pata") ||
      lower.includes("contact") ||
      lower.includes("phone")
    ) {
      return NextResponse.json({
        reply: pickLang(langMode, {
          hi:
            `🏫 **सर्वदा मॉडर्न सेकेंडरी स्कूल**\n\n` +
            `• **स्कूल का समय (School Timings):** सोमवार से शनिवार, **प्रातः 7:30 से दोपहर 1:30 बजे तक**\n` +
            `• **कार्यालय व एडमिशन डेस्क:** सोमवार से शनिवार, प्रातः 8:00 से दोपहर 2:30 बजे तक (नर्सरी फॉर्म: प्रातः 9:00 – 11:00 बजे)\n` +
            `• **पता:** ${SCHOOL_INFO.address}\n` +
            `• **संपर्क नंबर:** ${SCHOOL_INFO.phoneDisplay}\n` +
            `• **CBSE मान्यता संख्या:** स्कूल आईडी ${SCHOOL_INFO.schoolId}\n\n` +
            `क्या आप उम्र पात्रता जांचना चाहते हैं या एडमिशन इंक्वायरी रजिस्टर करना चाहते हैं?`,
          hinglish:
            `🏫 **Sarvada Modern Secondary School**\n\n` +
            `• **School Timings:** Monday to Saturday, **7:30 AM – 1:30 PM**\n` +
            `• **Office & Admission Desk:** ${SCHOOL_INFO.officeHours}\n` +
            `• **Address:** ${SCHOOL_INFO.address}\n` +
            `• **Contact Number:** ${SCHOOL_INFO.phoneDisplay}\n` +
            `• **CBSE Affiliation:** School ID ${SCHOOL_INFO.schoolId}\n\n` +
            `Kya aap age eligibility check karna chahte hain ya admission inquiry register karna chahte hain?`,
          en:
            `🏫 **Sarvada Modern Secondary School**\n\n` +
            `• **School Timings:** **${SCHOOL_INFO.schoolTimings}**\n` +
            `• **Office & Admission Desk:** ${SCHOOL_INFO.officeHours}\n` +
            `• **Address:** ${SCHOOL_INFO.address}\n` +
            `• **Contact Number:** ${SCHOOL_INFO.phoneDisplay}\n` +
            `• **CBSE Affiliation:** School ID ${SCHOOL_INFO.schoolId}\n\n` +
            `Would you like to check age eligibility or register for admission?`,
        }),
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // ANTI-AMNESIA GUARD: If partial context exists, NEVER show generic welcome greeting!
    if (currentCtx.grade || currentCtx.studentName || currentCtx.phone || currentCtx.parentName || currentCtx.fatherName) {
      currentCtx.stage = "COLLECTING_DETAILS";

      const ackReply = pickLang(langMode, {
        hi:
          `नमस्ते! 🙏 **सर्वदा मॉडर्न सेकेंडरी स्कूल** में ` +
          (currentCtx.grade ? `**${currentCtx.grade}** ` : "") +
          (currentCtx.studentName ? `छात्र **${currentCtx.studentName}** ` : "") +
          `के एडमिशन संदर्भ में:\n\n` +
          (!currentCtx.studentName
            ? `कृपया **छात्र / छात्रा का पूरा नाम (Student's Full Name)** बताएं:`
            : !currentCtx.parentName && !currentCtx.fatherName
              ? `कृपया **पिता या माता का नाम (Father's or Mother's Name)** बताएं:`
              : !currentCtx.phone || !validateIndianPhone(currentCtx.phone).valid
                ? `कृपया अपना **10 अंकों का सही मोबाइल नंबर** दर्ज करें (6, 7, 8 या 9 से शुरू होने वाला):`
                : `क्या आप फॉर्म सबमिट कर अपना एडमिशन रेफरेंस नंबर जारी करवाना चाहते हैं?`),
        hinglish:
          `Namaste! 🙏 **Sarvada Modern Secondary School** mein ` +
          (currentCtx.grade ? `**${currentCtx.grade}** ` : "") +
          (currentCtx.studentName ? `student **${currentCtx.studentName}** ` : "") +
          `ke admission ke liye:\n\n` +
          (!currentCtx.studentName
            ? `Kripya **Student ka Full Name** neeche type karein:`
            : !currentCtx.parentName && !currentCtx.fatherName
              ? `Kripya **Father ya Mother ka Full Name** neeche type karein:`
              : !currentCtx.phone || !validateIndianPhone(currentCtx.phone).valid
                ? `Kripya apna **10-digit valid Indian Mobile Number** enter karein (6, 7, 8 ya 9 se shuru):`
                : `Kya aap apna admission form submit karke Reference Number generate karna chahte hain?`),
        en:
          `Namaste! 🙏 Regarding admission ` +
          (currentCtx.grade ? `for **${currentCtx.grade}** ` : "") +
          (currentCtx.studentName ? `for student **${currentCtx.studentName}** ` : "") +
          `at **Sarvada Modern Secondary School**:\n\n` +
          (!currentCtx.studentName
            ? `Please type the **Student's Full Name** below:`
            : !currentCtx.parentName && !currentCtx.fatherName
              ? `Please type the **Father's or Mother's Full Name** below:`
              : !currentCtx.phone || !validateIndianPhone(currentCtx.phone).valid
                ? `Please enter a valid **10-digit Indian Mobile Number** starting with 6, 7, 8, or 9 below:`
                : `Would you like to finalize and submit your admission registration?`),
      });

      return NextResponse.json({
        reply: ackReply,
        sessionContext: currentCtx,
        suggestedActions: generateSuggestedActions(currentCtx),
        executedTools,
      });
    }

    // DEFAULT ROUTE: CLEAN & WELCOMING — NEVER REPEAT WELCOME ON FOLLOW-UP TURNS
    const isFollowUpTurn = Array.isArray(history) && history.length >= 2;
    const defaultReply = isFollowUpTurn
      ? pickLang(langMode, {
          hi:
            `कृपया स्पष्ट बताएं कि मैं आपकी किस प्रकार सहायता करूँ?\n\n` +
            `• **नया दाखिला (Admission):** **कक्षा (Class)** बताएं (जैसे \`Nursery\`, \`LKG\`, \`Class 1st\`, \`Class 6th\`)\n` +
            `• **उम्र पात्रता जांच:** बच्चे की **जन्मतिथि (DOB)** \`DD-MM-YYYY\` में लिखें (जैसे \`15-05-2022\`)\n` +
            `• या नीचे दिए विकल्पों में से चुनें:`,
          hinglish:
            `Main aapki kaise madad karoon? Kripya neeche mein se ek bataein:\n\n` +
            `• **New Admission ke liye:** Aap **kis Class** mein admission chahte hain? (jaise \`Nursery\`, \`LKG\`, \`Class 1st\`, \`Class 6th\`)\n` +
            `• **Age Check ke liye:** Bache ki sahi **Date of Birth (DOB)** \`DD-MM-YYYY\` format mein likhein (jaise \`15-05-2022\`)\n` +
            `• Ya neeche diye buttons mein se select karein:`,
          en:
            `How would you like to proceed? Please share one of the following:\n\n` +
            `• **Start Admission Registration:** Tell me which **Class** you want (e.g. \`Nursery\`, \`LKG\`, \`Class 1st\`, \`Class 6th\`)\n` +
            `• **Check Age Eligibility:** Enter your child's **Date of Birth (DOB)** in \`DD-MM-YYYY\` format (e.g. \`15-05-2022\`)\n` +
            `• Or choose one of the quick options below:`,
        })
      : pickLang(langMode, {
          hi:
            `नमस्ते! 🙏 **सर्वदा मॉडर्न सेकेंडरी स्कूल** (CBSE 1104340) में आपका स्वागत है।\n\n` +
            `मैं आपका **AI एडमिशन काउंसलर** हूँ। आप अपने बच्चे के लिए किस **कक्षा (Class)** में दाखिला लेना चाहते हैं या उनकी **जन्मतिथि (DOB)** बताएं ताकि मैं तुरंत पूरी सहायता कर सकूँ!`,
          hinglish:
            `Namaste! 🙏 **Sarvada Modern Secondary School** (CBSE 1104340) mein aapka swagat hai.\n\n` +
            `Main aapka **AI Admission Counselor** hoon. Aap apne bache ke liye kis **Class** mein admission karwana chahte hain ya unki **Date of Birth (DOB)** \`DD-MM-YYYY\` mein bataein taaki main turant madad kar sakoon!`,
          en:
            `Namaste! 🙏 Welcome to **Sarvada Modern Secondary School**.\n\n` +
            `How can I help you today? Please tell me which **Class** you are interested in or share your child's **Date of Birth** to get started.`,
        });

    return NextResponse.json({
      reply: defaultReply,
      sessionContext: currentCtx,
      suggestedActions: generateSuggestedActions(currentCtx),
      executedTools,
    });
  } catch (error: any) {
    console.error("Admission agent error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process inquiry" },
      { status: 500 }
    );
  }
}
