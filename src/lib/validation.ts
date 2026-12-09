// ============================================================
// Shared Validation Utilities for Contacts, Admissions & Enquiries
// ============================================================

export interface PhoneValidationResult {
  valid: boolean;
  /** Clean 10-digit Indian mobile number (empty string if invalid) */
  normalized: string;
  /** Formatted display number e.g. "+91 98765 43210" */
  formatted: string;
  error?: string;
}

export interface FieldValidationResult {
  valid: boolean;
  sanitized: string;
  error?: string;
}

const VALID_CONTACT_SUBJECTS = [
  "General Inquiry",
  "Admission Query",
  "Transport Issue",
  "Fee Related",
  "Admissions",
  "Fee Structure",
  "Academic Query",
  "Other",
] as const;

/**
 * Validates and normalizes Indian mobile phone numbers.
 * Accepted formats:
 *  - 10 digits starting with 6, 7, 8, or 9 (e.g. 9876543210)
 *  - 11 digits with leading 0 (e.g. 09876543210)
 *  - 12 digits with 91 or +91 prefix (e.g. +91 98765 43210, 91-9876543210)
 * Rejects:
 *  - Letters or invalid symbols
 *  - Less than 10 or more than 12 digits (never truncates silently with .slice(-10))
 *  - Numbers starting with 0-5
 *  - All identical digits (e.g. 9999999999, 8888888888)
 */
export function validateIndianPhone(rawInput: string): PhoneValidationResult {
  const raw = String(rawInput ?? "").trim();

  if (!raw) {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: "Phone number is required.",
    };
  }

  // Only allow digits, spaces, hyphens, parentheses, and a single leading '+'
  if (!/^\+?[\d\s\-()]+$/.test(raw) || raw.slice(1).includes("+")) {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: "Phone number can only contain digits, spaces, hyphens, and an optional +91 prefix.",
    };
  }

  const digitsOnly = raw.replace(/\D/g, "");

  let core10 = "";
  if (digitsOnly.length === 10) {
    core10 = digitsOnly;
  } else if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    core10 = digitsOnly.slice(1);
  } else if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
    core10 = digitsOnly.slice(2);
  } else if (digitsOnly.length < 10) {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: `Phone number must be 10 digits (currently ${digitsOnly.length} digit${digitsOnly.length === 1 ? "" : "s"}).`,
    };
  } else {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: "Too many digits. Enter a valid 10-digit Indian mobile number (optional +91 or 0 prefix).",
    };
  }

  if (!/^[6-9]\d{9}$/.test(core10)) {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: "Indian mobile numbers must start with 6, 7, 8, or 9.",
    };
  }

  // Reject dummy all-same-digit numbers like 9999999999, 8888888888, 7777777777, 6666666666
  if (/^(\d)\1{9}$/.test(core10)) {
    return {
      valid: false,
      normalized: "",
      formatted: "",
      error: "Please enter a valid mobile number (all identical digits are not allowed).",
    };
  }

  return {
    valid: true,
    normalized: core10,
    formatted: `+91 ${core10.slice(0, 5)} ${core10.slice(5)}`,
  };
}

/**
 * Safely normalizes an Indian phone string to 10 digits if valid, or returns "".
 */
export function normalizeIndianPhone10(rawInput?: string): string {
  if (!rawInput) return "";
  const res = validateIndianPhone(rawInput);
  return res.valid ? res.normalized : "";
}

/**
 * Validates person names (Contact Full Name, Student Name, Parent Name).
 * Allows Unicode letters (English + Indian scripts), spaces, periods, apostrophes, and hyphens.
 */
export function validatePersonName(
  rawInput: string,
  fieldLabel: string = "Full Name",
  options: { required?: boolean; minLength?: number; maxLength?: number } = {}
): FieldValidationResult {
  const { required = true, minLength = 2, maxLength = 80 } = options;
  const sanitized = String(rawInput ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!sanitized) {
    if (!required) return { valid: true, sanitized: "" };
    return { valid: false, sanitized: "", error: `${fieldLabel} is required.` };
  }

  if (sanitized.length < minLength) {
    return {
      valid: false,
      sanitized,
      error: `${fieldLabel} must be at least ${minLength} characters.`,
    };
  }

  if (sanitized.length > maxLength) {
    return {
      valid: false,
      sanitized,
      error: `${fieldLabel} must be ${maxLength} characters or fewer.`,
    };
  }

  if (/\d/.test(sanitized)) {
    return {
      valid: false,
      sanitized,
      error: `${fieldLabel} cannot contain numbers.`,
    };
  }

  // Allow letters across Latin and Indic scripts, combining marks, spaces, '.', '\'', '-'
  if (!/^[\p{L}\p{M}\s.'-]+$/u.test(sanitized)) {
    return {
      valid: false,
      sanitized,
      error: `${fieldLabel} contains invalid characters. Use letters and spaces only.`,
    };
  }

  const lettersOnly = sanitized.replace(/[\s.'-]/g, "");
  if (lettersOnly.length < minLength) {
    return {
      valid: false,
      sanitized,
      error: `${fieldLabel} must include at least ${minLength} letters.`,
    };
  }

  // Reject single-character keyboard mashing like "aaaa" or "xxxx"
  if (/^(.)\1{2,}$/u.test(lettersOnly.toLowerCase())) {
    return {
      valid: false,
      sanitized,
      error: `Please enter a valid ${fieldLabel.toLowerCase()}.`,
    };
  }

  return { valid: true, sanitized };
}

/**
 * Validates email addresses strictly (requires proper domain + >=2 letter TLD).
 */
export function validateEmail(
  rawInput: string,
  options: { required?: boolean } = {}
): FieldValidationResult {
  const { required = true } = options;
  const sanitized = String(rawInput ?? "").trim();

  if (!sanitized) {
    if (!required) return { valid: true, sanitized: "" };
    return { valid: false, sanitized: "", error: "Email address is required." };
  }

  if (sanitized.length > 120) {
    return {
      valid: false,
      sanitized,
      error: "Email address is too long (maximum 120 characters).",
    };
  }

  // Must not have spaces, consecutive dots, or missing TLD (e.g. "a@b")
  if (
    /\s/.test(sanitized) ||
    sanitized.includes("..") ||
    !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(sanitized)
  ) {
    return {
      valid: false,
      sanitized,
      error: "Please enter a valid email address (e.g. name@example.com).",
    };
  }

  const domainPart = sanitized.split("@")[1] || "";
  if (domainPart.startsWith(".") || domainPart.startsWith("-") || domainPart.endsWith("-")) {
    return {
      valid: false,
      sanitized,
      error: "Please enter a valid email domain.",
    };
  }

  return { valid: true, sanitized: sanitized.toLowerCase() };
}

/**
 * Validates contact/enquiry message bodies.
 */
export function validateMessage(
  rawInput: string,
  options: { required?: boolean; minLength?: number; maxLength?: number; label?: string } = {}
): FieldValidationResult {
  const {
    required = true,
    minLength = 10,
    maxLength = 2000,
    label = "Message",
  } = options;
  const sanitized = String(rawInput ?? "").trim();

  if (!sanitized) {
    if (!required) return { valid: true, sanitized: "" };
    return { valid: false, sanitized: "", error: `${label} is required.` };
  }

  if (sanitized.length < minLength) {
    return {
      valid: false,
      sanitized,
      error: `Please provide a clearer ${label.toLowerCase()} (at least ${minLength} characters).`,
    };
  }

  if (sanitized.length > maxLength) {
    return {
      valid: false,
      sanitized,
      error: `${label} must be under ${maxLength} characters.`,
    };
  }

  return { valid: true, sanitized };
}

/**
 * Validates Contact subject selection.
 */
export function validateSubject(rawInput: string): FieldValidationResult {
  const sanitized = String(rawInput ?? "").trim();
  if (!sanitized) {
    return { valid: false, sanitized: "", error: "Please select a subject." };
  }
  if (
    (VALID_CONTACT_SUBJECTS as readonly string[]).includes(sanitized) ||
    (sanitized.length >= 3 && sanitized.length <= 80)
  ) {
    return { valid: true, sanitized };
  }
  return { valid: false, sanitized, error: "Please select a valid inquiry subject." };
}

/**
 * Validates Date of Birth for student admission enquiries.
 */
export function validateChildDOB(
  rawInput: string,
  options: { required?: boolean; minAgeYears?: number; maxAgeYears?: number } = {}
): FieldValidationResult {
  const { required = true, minAgeYears = 1.5, maxAgeYears = 20 } = options;
  const sanitized = String(rawInput ?? "").trim();

  if (!sanitized) {
    if (!required) return { valid: true, sanitized: "" };
    return { valid: false, sanitized: "", error: "Child's Date of Birth is required." };
  }

  const dob = new Date(sanitized);
  if (isNaN(dob.getTime())) {
    return { valid: false, sanitized, error: "Please enter a valid Date of Birth." };
  }

  const now = new Date();
  if (dob > now) {
    return {
      valid: false,
      sanitized,
      error: "Date of Birth cannot be in the future.",
    };
  }

  const ageYears = (now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  if (ageYears < minAgeYears || ageYears > maxAgeYears) {
    return {
      valid: false,
      sanitized,
      error: `Please enter a valid student Date of Birth (age between ${minAgeYears} and ${maxAgeYears} years).`,
    };
  }

  return { valid: true, sanitized };
}

/**
 * Validates all fields of the Contact / Quick Enquiry forms in one call.
 */
export function validateContactSubmission(input: {
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
  requireEmail?: boolean;
  requireMessage?: boolean;
  minMessageLength?: number;
}) {
  const errors: Record<string, string> = {};

  const nameRes = validatePersonName(input.name, "Full Name");
  if (!nameRes.valid && nameRes.error) errors.name = nameRes.error;

  const phoneRes = validateIndianPhone(input.phone);
  if (!phoneRes.valid && phoneRes.error) errors.phone = phoneRes.error;

  const emailRes = validateEmail(input.email ?? "", {
    required: input.requireEmail ?? true,
  });
  if (!emailRes.valid && emailRes.error) errors.email = emailRes.error;

  const subjectRes = validateSubject(input.subject ?? "General Inquiry");
  if (!subjectRes.valid && subjectRes.error) errors.subject = subjectRes.error;

  const msgRes = validateMessage(input.message ?? "", {
    required: input.requireMessage ?? true,
    minLength: input.minMessageLength ?? 10,
  });
  if (!msgRes.valid && msgRes.error) errors.message = msgRes.error;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: nameRes.sanitized,
      phone: phoneRes.normalized,
      formattedPhone: phoneRes.formatted,
      email: emailRes.sanitized,
      subject: subjectRes.sanitized,
      message: msgRes.sanitized,
    },
  };
}
