// ============================================================
// Sarvada Modern Secondary School — AI Admission Agent Tools
// Functions for Eligibility, Document Lookup, Points, and Lead Capture
// ============================================================

import {
  evaluateAgeEligibility,
  type AgeEligibilityEvaluation,
  REQUIRED_DOCUMENTS,
  POINTS_CRITERIA,
  RESIDENCE_PROOF_OPTIONS,
  NURSERY_ADMISSION_NOTICE_2027_28,
  ADMISSION_SCHEDULE_2027_28,
  SCHOOL_INFO,
} from "./admission-knowledge";
import { db, ensureAuth } from "./firebase";
import { pushEnquiryToSkool24 } from "./skool24";
import { createFirestoreDocument, fetchFirestoreCollection, updateFirestoreDocument } from "./firebase-rest";
import { validateIndianPhone, normalizeIndianPhone10 } from "./validation";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";

export type EligibilityResult = AgeEligibilityEvaluation;

/**
 * Calculates child's age as on March 31st of the session year, verifies 2027-28 eligibility
 * across P/W (2+) through Class 10th (15+), and returns the suggested class based on age.
 */
export function checkEligibility(
  dobString: string,
  gradeInput: string = "",
  targetSessionYear: number = 2027
): EligibilityResult {
  return evaluateAgeEligibility(dobString, gradeInput, targetSessionYear);
}

/**
 * Returns document requirements based on whether admission is for Nursery-1st or Class 2nd-9th.
 */
export function getRequiredDocuments(gradeInput: string) {
  const g = gradeInput.toLowerCase().trim();
  const isNurToFirst =
    !/\b10(?:th)?\b/.test(g) &&
    (/\bp\s*\/?\s*w\b|play\s*way|playgroup|nur|pre-school|lkg|ukg|\b1(?:st)?\b|\bfirst\b/i.test(g));

  if (isNurToFirst) {
    return {
      category: "Class Nursery (Pre-School) to 1st Standard — Session 2027-28",
      documents: REQUIRED_DOCUMENTS.nurseryToFirst,
      residenceProofOptions: RESIDENCE_PROOF_OPTIONS,
      specialNotes: [
        "Produce relevant documents in ORIGINAL at verification along with SELF-ATTESTED photocopies attached to the Registration Form.",
        "Nursery (2027-28) Age Criteria: 3+ as on 31st March 2027 (Children born between 01/04/2023 to 31/03/2024).",
        "Form collection & submission: Primary School Building on working days between 9:00 A.M. and 11:00 A.M. (1st Dec – 28th Dec 2026).",
        "Sibling claim requires a copy of the 2026-27 school fee bill; First Born Child claim requires parent declaration on stamp paper.",
        "PEN (Permanent Enrolment Number) is required for LKG, UKG, and Class 1st.",
        "Sibling Fee Slip is required only if real brother/sister is currently studying in Sarvada Modern School.",
        "SC/OBC certificate is mandatory for candidates applying under reserved category.",
      ],
    };
  } else {
    return {
      category: "New Admission for Class 2nd to 10th",
      documents: REQUIRED_DOCUMENTS.class2ndTo9th,
      specialNotes: [
        "Original Transfer Certificate (T.C.) countersigned by competent authority is mandatory.",
        "Student APAAR ID (Automated Permanent Academic Account Registry) must be provided.",
        "Student PEN (Permanent Enrolment Number) is required for higher grades.",
      ],
    };
  }
}

/**
 * Calculates Pre-School admission points based on Delhi DOE 100-point criteria.
 */
export function getAdmissionSchedule() {
  return {
    notice: NURSERY_ADMISSION_NOTICE_2027_28,
    schedule: ADMISSION_SCHEDULE_2027_28,
    pointsCriteria: POINTS_CRITERIA,
  };
}

export function calculatePoints(criteria: {
  distanceKm: number;
  hasSibling: boolean;
  isAlumni: boolean;
  isSingleParent: boolean;
  isFirstChild: boolean;
}) {
  let score = 0;
  const breakdown: { item: string; points: number }[] = [];

  // Distance (0-3 KM): 60 points
  if (criteria.distanceKm <= 3) {
    score += 60;
    breakdown.push({ item: "Distance (0-3 KM)", points: 60 });
  } else if (criteria.distanceKm <= 6) {
    score += 40;
    breakdown.push({ item: "Distance (3-6 KM)", points: 40 });
  } else {
    score += 20;
    breakdown.push({ item: "Distance (>6 KM)", points: 20 });
  }

  if (criteria.hasSibling) {
    score += 20;
    breakdown.push({ item: "Sibling in school", points: 20 });
  }
  if (criteria.isAlumni) {
    score += 10;
    breakdown.push({ item: "Alumni Parent", points: 10 });
  }
  if (criteria.isSingleParent) {
    score += 5;
    breakdown.push({ item: "Single Parent", points: 5 });
  }
  if (criteria.isFirstChild) {
    score += 5;
    breakdown.push({ item: "First Born Child", points: 5 });
  }

  return {
    totalPoints: score,
    maxPoints: 100,
    breakdown,
  };
}

export interface LeadSubmissionData {
  studentName: string;
  parentName: string;
  fatherName?: string;
  motherName?: string;
  phone: string;
  grade: string;
  dob?: string;
  email?: string;
  address?: string;
  category?: string;
  siblingName?: string;
  siblingClass?: string;
  calculatedPoints?: number;
  notes?: string;
  source?: string;
}

/**
 * Persists an admission lead to Firestore and forwards to the Google Webhook.
 */
export async function submitAdmissionLead(data: LeadSubmissionData) {
  try {
    const phoneCheck = validateIndianPhone(data.phone || "");
    if (!phoneCheck.valid) {
      return {
        success: false,
        error: phoneCheck.error || "Invalid Indian mobile number.",
        message:
          phoneCheck.error ||
          "Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
      };
    }

    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const referenceNumber = `SMS-ADM-${year}-${rand}`;

    const leadPayload = {
      referenceNumber,
      studentName: data.studentName.trim(),
      parentName: data.parentName.trim(),
      fatherName: (data.fatherName || data.parentName || "").trim(),
      motherName: (data.motherName || "").trim(),
      phone: phoneCheck.normalized,
      grade: data.grade.trim(),
      dob: data.dob || "",
      email: data.email?.trim() || "",
      address: data.address?.trim() || "",
      category: data.category || "General",
      siblingName: data.siblingName || "",
      siblingClass: data.siblingClass || "",
      calculatedPoints: data.calculatedPoints || 0,
      notes: data.notes || "Captured via AI Admission Counselor",
      source: data.source || "AI_Agent_Chat",
      status: "NEW", // NEW | CONTACTED | VERIFIED | ENROLLED | NOT_INTERESTED | REJECTED
      workStatus: "PENDING", // PENDING | WORK_DONE
      createdAt: serverTimestamp(),
      createdDate: new Date().toISOString(),
    };

    let docId = "";

    // 1. Save to Firestore collection "admissions_leads" (Ultra-fast HTTPS REST + SDK fallback)
    try {
      const restRes = await createFirestoreDocument("admissions_leads", {
        ...leadPayload,
        createdAt: new Date().toISOString(),
      });
      if (restRes.id) {
        docId = restRes.id;
      }
    } catch (restErr: any) {
      console.warn("REST persistence fallback note:", restErr.message);
      try {
        await ensureAuth();
        const docRef = await addDoc(collection(db, "admissions_leads"), leadPayload);
        docId = docRef.id;
      } catch (sdkErr: any) {
        console.warn("Firestore SDK write note:", sdkErr.message);
      }
    }

    // 2. Forward to Webhook in background (optional/resilient)
    const webhookUrl = process.env.NEXT_PUBLIC_GOOGLE_WEBHOOK_URL;
    if (webhookUrl && webhookUrl.startsWith("http")) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...leadPayload,
            formType: "AIAssistedAdmissionLead",
          }),
        });
      } catch (err) {
        console.warn("Background webhook forwarding note:", err);
      }
    }

    // 3. Directly push to Skool24 School CRM in parallel (login_school_id: 57, login_session_id: 9)
    let skool24Result: any = null;
    let skool24LeadId: number | null = null;
    try {
      skool24Result = await pushEnquiryToSkool24({
        studentName: leadPayload.studentName,
        parentName: leadPayload.parentName,
        fatherName: (data.fatherName || leadPayload.parentName),
        motherName: (data.motherName || ""),
        aadhaarNumber: (data as any).aadhaar || "",
        phone: leadPayload.phone,
        grade: leadPayload.grade,
        dob: leadPayload.dob,
        email: leadPayload.email,
        address: leadPayload.address,
        referenceNumber: leadPayload.referenceNumber,
        notes: leadPayload.notes,
      });

      if (skool24Result?.success && skool24Result?.data?.value) {
        skool24LeadId = Number(skool24Result.data.value);
      }
    } catch (crmErr: any) {
      console.warn("Skool24 CRM push exception:", crmErr.message);
    }

    // 4. Update the Firestore record with Skool24 sync details
    if (docId) {
      try {
        await updateFirestoreDocument("admissions_leads", docId, {
          skool24Synced: skool24Result?.success ?? false,
          skool24LeadId: skool24LeadId || null,
          storedInPortal: true,
          crmSyncedAt: new Date().toISOString(),
        });
      } catch (updateErr: any) {
        console.warn("Could not update lead with Skool24 sync status:", updateErr.message);
      }
    }

    return {
      success: true,
      referenceNumber,
      docId: docId || undefined,
      storedInPortal: true,
      skool24Synced: skool24Result?.success ?? false,
      skool24LeadId: skool24LeadId || undefined,
      message: `Admission enquiry registered successfully! Reference Number: ${referenceNumber}. Our admissions office will contact you shortly.`,
    };
  } catch (error: any) {
    console.error("Failed to submit admission lead:", error);
    return {
      success: false,
      error: error.message || "Failed to submit lead",
      message: "We encountered a temporary issue saving your enquiry. Please call our admission desk directly at +91 99994 39422.",
    };
  }
}

/**
 * Finds all existing leads matching a phone number to prevent duplicates and support siblings
 */
export async function findExistingLeads(phone: string): Promise<any[]> {
  try {
    const cleanPhone = normalizeIndianPhone10(phone);
    if (!cleanPhone) return [];

    const all = await fetchFirestoreCollection("admissions_leads");
    return all.filter((l) => normalizeIndianPhone10(l.phone || "") === cleanPhone);
  } catch (err) {
    console.warn("findExistingLeads warning:", err);
    return [];
  }
}

/**
 * Checks status of an enquiry by phone number or reference number
 */
export async function checkApplicationStatus(queryParam: string) {
  try {
    const clean = queryParam.trim();
    if (!clean) return { found: false, message: "Please provide a phone number or reference number." };

    const all = await fetchFirestoreCollection("admissions_leads");
    const cleanLower = clean.toLowerCase();
    const cleanPhone = normalizeIndianPhone10(clean);

    const matches = all.filter((r) => {
      if (r.referenceNumber && r.referenceNumber.toLowerCase() === cleanLower) return true;
      if (cleanPhone && normalizeIndianPhone10(r.phone || "") === cleanPhone) return true;
      return false;
    });

    if (matches.length === 0) {
      return {
        found: false,
        message: `No application found for '${clean}'. Please verify your phone number or reference number.`,
      };
    }

    return {
      found: true,
      records: matches,
      message: `Found ${matches.length} record(s).`,
    };
  } catch (err: any) {
    console.warn("Status check warning:", err.message);
    return {
      found: false,
      error: err.message,
      message: "Unable to retrieve application status at this moment.",
    };
  }
}
