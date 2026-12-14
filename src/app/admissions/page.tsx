"use client";

import { useState, useEffect } from "react";
import { subscribePublicAdmissionSettings } from "@/lib/public-firestore";
import AdmissionChatbot from "@/components/AdmissionChatbot";
import AntiSpamCaptcha from "@/components/AntiSpamCaptcha";
import {
  REQUIRED_DOCUMENTS,
  AGE_ELIGIBILITY_CHART_2027_28,
  evaluateAgeEligibility,
  RESIDENCE_PROOF_OPTIONS,
  POINTS_CRITERIA,
  NURSERY_ADMISSION_NOTICE_2027_28,
  ADMISSION_SCHEDULE_2027_28,
} from "@/lib/admission-knowledge";
import { validateIndianPhone, validatePersonName, validateMessage } from "@/lib/validation";

export default function AdmissionsPage() {
  const [admissionSettings, setAdmissionSettings] = useState({
    session: "2027-28",
    ageCriteria: "3+ as on 31.03.2027 (Born 01/04/2023 – 31/03/2024)",
    deadline: "28th Dec 2026 (11:00 AM)",
    isActive: true,
  });

  const [activeTab, setActiveTab] = useState<"ai_counselor" | "manual_form">("ai_counselor");
  const [documentCategory, setDocumentCategory] = useState<"nursery_to_1st" | "class_2nd_to_9th">("nursery_to_1st");
  const [checkerDob, setCheckerDob] = useState("");
  const [checkerGrade, setCheckerGrade] = useState("");

  const ageCheckResult = checkerDob ? evaluateAgeEligibility(checkerDob, checkerGrade, 2027) : null;

  const [formData, setFormData] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    grade: "Nursery",
    message: "",
  });

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [leadRefNumber, setLeadRefNumber] = useState("");
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateSingle = (key: string, val: string): string | undefined => {
    if (key === "studentName") return validatePersonName(val, "Student Name").error;
    if (key === "parentName") return validatePersonName(val, "Parent Name").error;
    if (key === "phone") return validateIndianPhone(val).error;
    if (key === "message") return validateMessage(val, { required: false, minLength: 2, label: "Message" }).error;
    return undefined;
  };

  const handleFieldChange = (key: keyof typeof formData, val: string) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
    if (touched[key] || fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: validateSingle(key, val) || "" }));
    }
  };

  const handleFieldBlur = (key: keyof typeof formData) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setFieldErrors((prev) => ({ ...prev, [key]: validateSingle(key, formData[key]) || "" }));
  };

  const phoneCheck = formData.phone.trim() ? validateIndianPhone(formData.phone) : null;

  useEffect(() => {
    return subscribePublicAdmissionSettings((data) => {
      setAdmissionSettings((prev) => ({
        ...prev,
        ...data,
      }));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setTouched({ studentName: true, parentName: true, phone: true, message: true });

    const sErr = validatePersonName(formData.studentName, "Student Name");
    const pErr = validatePersonName(formData.parentName, "Parent Name");
    const phErr = validateIndianPhone(formData.phone);
    const mErr = validateMessage(formData.message, { required: false, minLength: 2, label: "Message" });

    const errs: Record<string, string> = {};
    if (!sErr.valid && sErr.error) errs.studentName = sErr.error;
    if (!pErr.valid && pErr.error) errs.parentName = pErr.error;
    if (!phErr.valid && phErr.error) errs.phone = phErr.error;
    if (!mErr.valid && mErr.error) errs.message = mErr.error;

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMessage(Object.values(errs)[0]);
      setStatus("error");
      return;
    }

    if (!isCaptchaVerified) {
      setErrorMessage("Please complete the human verification question below.");
      return;
    }

    setFieldErrors({});
    setStatus("submitting");

    try {
      const res = await fetch("/api/enquiry/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: sErr.sanitized,
          parentName: pErr.sanitized,
          phone: phErr.normalized,
          grade: formData.grade,
          message: mErr.sanitized,
          source: "Admissions_Page_Form",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        throw new Error(data.error || "Submission failed. Please try again.");
      }

      setLeadRefNumber(data.referenceNumber || "");
      setStatus("success");
      setFormData({ studentName: "", parentName: "", phone: "", grade: "Nursery", message: "" });
      setTouched({});
      setFieldErrors({});
      setTimeout(() => setStatus("idle"), 10000);
    } catch (error: any) {
      console.error("Submission error:", error);
      setErrorMessage(error.message || "Failed to submit enquiry.");
      setStatus("error");
    }
  };

  return (
    <main className="flex-grow">
      {/* ── Hero Section ───────────────────────────────────── */}
      <section className="relative h-[55vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            alt="Admissions Hero"
            className="w-full h-full object-cover"
            src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=2040&auto=format&fit=crop"
          />
          <div className="absolute inset-0 bg-primary/90 mix-blend-multiply"></div>
        </div>
        <div className="relative z-10 text-center px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-secondary/20 text-secondary border border-secondary/30 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
            <span>✨</span> Directorate of Education (DOE) Delhi Guidelines
          </div>
          <h1 className="font-display-lg text-display-lg text-on-primary mb-4 uppercase tracking-tight">
            Admissions {admissionSettings.session}
          </h1>
          <p className="font-body-lg text-on-primary/80 max-w-2xl mx-auto">
            CBSE Affiliated · School ID: 1104340 · 54 Years of Academic Excellence in Karawal Nagar & Sadatpur.
          </p>
        </div>
      </section>

      {/* ── Main Content Grid ──────────────────────────────── */}
      <section className="py-section-padding px-margin-mobile md:px-margin-desktop bg-background">
        <div className="max-w-container-max mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
          <div className="lg:col-span-7 space-y-12">
            {/* Age Criteria Banner & Interactive Class Suggester (2027-28) */}
            <div id="age-eligibility" className="bg-surface-container-low p-8 border border-surface-variant/40 shadow-sm scroll-mt-28">
              <h2 className="font-headline-md text-primary mb-6 border-l-4 border-secondary pl-5 uppercase tracking-widest flex items-center justify-between flex-wrap gap-2">
                <span>Age Eligibility &amp; Class Chart (2027-28)</span>
                <span className="text-xs bg-primary text-on-primary px-3 py-1 font-label-caps normal-case">
                  Cut-off: 31st March 2027
                </span>
              </h2>

              {/* Instant DOB -> Class Eligibility & Suggested Class Calculator */}
              <div className="mb-6 p-5 bg-surface-container-lowest border border-primary/20 shadow-xs space-y-4">
                <p className="font-label-caps text-[11px] uppercase tracking-widest text-secondary font-bold">
                  Instant Age &amp; Class Eligibility Checker (Session {admissionSettings.session})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-label-caps uppercase tracking-wider text-on-surface-variant mb-1">
                      Child&apos;s Date of Birth
                    </label>
                    <input
                      type="date"
                      value={checkerDob}
                      onChange={(e) => setCheckerDob(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-container border border-surface-variant focus:border-primary outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-label-caps uppercase tracking-wider text-on-surface-variant mb-1">
                      Target Class (Optional — or Auto-Suggest)
                    </label>
                    <select
                      value={checkerGrade}
                      onChange={(e) => setCheckerGrade(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-container border border-surface-variant focus:border-primary outline-none text-sm"
                    >
                      <option value="">Auto-Suggest Best Class by Age</option>
                      {AGE_ELIGIBILITY_CHART_2027_28.map((row) => (
                        <option key={row.key} value={row.grade}>
                          {row.grade} ({row.minAgeYears}+ yrs · {row.birthYearBand})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {ageCheckResult && (
                  <div
                    className={`p-4 border text-xs space-y-1.5 ${
                      ageCheckResult.eligible
                        ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                        : "bg-amber-50 border-amber-200 text-amber-950"
                    }`}
                  >
                    <p className="font-bold">
                      Age as on 31st March 2027: {ageCheckResult.calculatedAge.formatted}
                    </p>
                    <p>{ageCheckResult.message}</p>
                    {ageCheckResult.suggestedClass && (
                      <p className="font-bold text-primary">
                        Suggested Class: {ageCheckResult.suggestedClass} ({ageCheckResult.suggestedBirthYearBand} · Born {ageCheckResult.suggestedDobWindow})
                      </p>
                    )}
                    {ageCheckResult.checkAndBalanceNote && (
                      <p className="text-[11px] opacity-85">{ageCheckResult.checkAndBalanceNote}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Complete 14-Level 2027-28 Age Matrix (P/W to 10th) */}
              <div className="overflow-x-auto mb-6 border border-surface-variant/60 bg-surface-container-lowest">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-surface-container border-b border-surface-variant">
                      <th className="py-2.5 px-4 font-label-caps uppercase tracking-widest">Age</th>
                      <th className="py-2.5 px-4 font-label-caps uppercase tracking-widest">Birth Year Band</th>
                      <th className="py-2.5 px-4 font-label-caps uppercase tracking-widest">Eligible DOB Range</th>
                      <th className="py-2.5 px-4 font-label-caps uppercase tracking-widest text-right">Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-variant/30 text-primary">
                    {AGE_ELIGIBILITY_CHART_2027_28.map((row) => (
                      <tr key={row.key} className="hover:bg-surface-container-low transition-colors">
                        <td className="py-2 px-4 font-bold">{row.minAgeYears}+</td>
                        <td className="py-2 px-4 font-medium">{row.birthYearBand}</td>
                        <td className="py-2 px-4 text-on-surface-variant text-xs">{row.dobWindow}</td>
                        <td className="py-2 px-4 text-right font-bold">{row.shortLabel} ({row.grade})</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-surface-container-lowest border-l-4 border-primary">
                  <span className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest block mb-1">
                    Active Session &amp; Nursery DOB Band
                  </span>
                  <p className="font-headline-sm text-primary">{admissionSettings.session}</p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {admissionSettings.ageCriteria}
                  </p>
                </div>
                <div className="p-4 bg-surface-container-lowest border-l-4 border-secondary">
                  <span className="font-label-caps text-xs text-on-surface-variant uppercase tracking-widest block mb-1">
                    Last Date / Form Window
                  </span>
                  <p className="font-headline-sm text-primary">{admissionSettings.deadline}</p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {NURSERY_ADMISSION_NOTICE_2027_28.formWindow} · {NURSERY_ADMISSION_NOTICE_2027_28.timings} ({NURSERY_ADMISSION_NOTICE_2027_28.submissionLocation})
                  </p>
                </div>
              </div>
              <div className="mt-4 p-3 bg-emerald-50/70 border border-emerald-200 text-emerald-950 text-xs flex items-center justify-between flex-wrap gap-2">
                <span>
                  <strong>Notice Highlight:</strong> {NURSERY_ADMISSION_NOTICE_2027_28.ewsNote}
                </span>
                <span className="text-[11px] font-medium text-emerald-800">
                  Originals + Self-Attested Photocopies required at verification
                </span>
              </div>
            </div>

            {/* Document Checklist with Tabs */}
            <div className="bg-surface-container-lowest p-8 border border-surface-variant/40 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-surface-variant pb-4">
                <h3 className="font-headline-sm text-primary uppercase tracking-widest flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary">inventory_2</span>
                  Mandatory Documents Required
                </h3>
                <div className="flex items-center gap-2 bg-surface-container p-1 rounded-sm">
                  <button
                    onClick={() => setDocumentCategory("nursery_to_1st")}
                    className={`px-3 py-1.5 text-xs font-label-caps uppercase tracking-wider transition-all ${
                      documentCategory === "nursery_to_1st"
                        ? "bg-primary text-on-primary font-bold shadow-sm"
                        : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    Nursery to 1st
                  </button>
                  <button
                    onClick={() => setDocumentCategory("class_2nd_to_9th")}
                    className={`px-3 py-1.5 text-xs font-label-caps uppercase tracking-wider transition-all ${
                      documentCategory === "class_2nd_to_9th"
                        ? "bg-primary text-on-primary font-bold shadow-sm"
                        : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    Class 2nd to 9th
                  </button>
                </div>
              </div>

              {documentCategory === "nursery_to_1st" ? (
                <div className="space-y-3">
                  <p className="text-xs text-secondary font-bold uppercase tracking-wider mb-2">
                    Official Document Checklist for Class Nursery to 1st:
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface-variant">
                    {REQUIRED_DOCUMENTS.nurseryToFirst.map((doc, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <strong className="text-primary">{doc.title}</strong>
                        <span className="text-xs text-on-surface-variant/80 ml-1">— {doc.desc}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 p-4 bg-surface-container-low border border-surface-variant/60 text-xs space-y-2">
                    <p className="font-bold text-primary uppercase tracking-wider text-[11px]">
                      Accepted Proof of Residence (Any One — Self-Attested Copy):
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-on-surface-variant">
                      {RESIDENCE_PROOF_OPTIONS.map((opt, idx) => (
                        <li key={idx}>{opt}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4 p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-sm space-y-1">
                    <p>
                      <strong>Important:</strong> {NURSERY_ADMISSION_NOTICE_2027_28.verificationNote}
                    </p>
                    <p>
                      <strong>Note:</strong> PEN (Permanent Enrolment Number) applies for LKG, UKG, and Class 1st. First Born Child claims require declaration on stamp paper, and Sibling claims require a 2026-27 school fee bill copy.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-secondary font-bold uppercase tracking-wider mb-2">
                    Official Document Checklist for New Admissions (Class 2nd to 9th):
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface-variant">
                    {REQUIRED_DOCUMENTS.class2ndTo9th.map((doc, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <strong className="text-primary">{doc.title}</strong>
                        <span className="text-xs text-on-surface-variant/80 ml-1">— {doc.desc}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 text-blue-900 text-xs rounded-sm">
                    <strong>Note:</strong> Transfer Certificate (T.C.) countersigned by the education department,
                    Student PEN (Permanent Enrolment Number), and Student APAAR ID are mandatory for admissions from Class 2nd onward.
                  </div>
                </div>
              )}
            </div>

            {/* 100-Point Pre-School Criteria (2027-28) */}
            <div className="bg-surface-container-lowest p-8 border border-surface-variant/40 shadow-sm">
              <h3 className="font-headline-sm text-primary mb-6 uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">military_tech</span>
                Admission Criteria ({NURSERY_ADMISSION_NOTICE_2027_28.session} · 100 Points Scale)
              </h3>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container border-b border-surface-variant">
                    <th className="py-3 px-5 font-label-caps text-xs uppercase tracking-widest">Criteria</th>
                    <th className="py-3 px-5 font-label-caps text-xs uppercase tracking-widest text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-variant/30 text-primary">
                  {POINTS_CRITERIA.map((row, i) => (
                    <tr key={i} className="hover:bg-surface-container-low transition-colors">
                      <td className="py-3.5 px-5">
                        <span className="font-bold uppercase tracking-wider text-xs block">{row.criterion}</span>
                        <span className="text-[11px] text-on-surface-variant">{row.desc}</span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-headline-sm text-base">{row.points}</td>
                    </tr>
                  ))}
                  <tr className="bg-primary text-on-primary">
                    <td className="py-3.5 px-5 font-bold uppercase tracking-[0.2em]">Total Score</td>
                    <td className="py-3.5 px-5 text-right font-headline-md text-lg">100</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Official Admission Schedule (General Category 2027-28) */}
            <div className="bg-surface-container-lowest p-8 border border-surface-variant/40 shadow-sm">
              <h3 className="font-headline-sm text-primary mb-2 uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">event_note</span>
                Pre-School (Nursery) Admission Schedule ({NURSERY_ADMISSION_NOTICE_2027_28.session})
              </h3>
              <p className="text-xs text-on-surface-variant mb-6">
                General Category important dates · Form collection &amp; submission at Primary School Building on all working days between 9:00 A.M. and 11:00 A.M.
              </p>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container border-b border-surface-variant">
                    <th className="py-3 px-5 font-label-caps text-xs uppercase tracking-widest">Particulars</th>
                    <th className="py-3 px-5 font-label-caps text-xs uppercase tracking-widest text-right">Time Schedule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-variant/30 text-primary">
                  {ADMISSION_SCHEDULE_2027_28.map((item, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low transition-colors">
                      <td className="py-3.5 px-5 text-xs sm:text-sm font-medium">{item.particulars}</td>
                      <td className="py-3.5 px-5 text-right font-bold text-xs sm:text-sm whitespace-nowrap">{item.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-on-surface-variant mt-4">
                <strong>Note:</strong> Registration form can also be downloaded on www.smsschool.net or directly below ({NURSERY_ADMISSION_NOTICE_2027_28.ewsNote}).
              </p>
            </div>

            {/* Offline Form Download Options */}
            <div className="p-6 bg-surface-container flex flex-col sm:flex-row items-center justify-between gap-4 border border-surface-variant/40">
              <div>
                <h4 className="font-bold text-primary text-sm uppercase tracking-wide">
                  Official Registration Form & SLFRC
                </h4>
                <p className="text-xs text-on-surface-variant">
                  Download the hardcopy registration form and submit with self-attested documents at the Primary School Building (9:00 AM – 11:00 AM).
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <a
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary font-label-caps text-xs uppercase tracking-widest hover:bg-secondary transition-all"
                  href="/admission-form.pdf"
                  download
                >
                  <span className="material-symbols-outlined text-[16px]">download</span>
                  Form (PDF)
                </a>
                <a
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-primary text-primary font-label-caps text-xs uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-all"
                  href="/slfrc-document.pdf"
                  download
                >
                  <span className="material-symbols-outlined text-[16px]">description</span>
                  SLFRC Doc
                </a>
              </div>
            </div>
          </div>

          {/* ── Interactive Right Column: AI Counselor & Form ── */}
          <aside id="inquiry-form" className="lg:col-span-5 sticky top-24 scroll-mt-32">
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={() => setActiveTab("ai_counselor")}
                className={`flex-1 py-3 text-xs font-label-caps uppercase tracking-wider flex items-center justify-center gap-2 border transition-all ${
                  activeTab === "ai_counselor"
                    ? "bg-slate-900 text-amber-300 border-slate-900 font-bold shadow-md"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>🎓</span> AI Admission Counselor
              </button>
              <button
                onClick={() => setActiveTab("manual_form")}
                className={`flex-1 py-3 text-xs font-label-caps uppercase tracking-wider flex items-center justify-center gap-2 border transition-all ${
                  activeTab === "manual_form"
                    ? "bg-primary text-on-primary border-primary font-bold shadow-md"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>📝</span> Standard Form
              </button>
            </div>

            {activeTab === "ai_counselor" ? (
              <AdmissionChatbot embedded={true} />
            ) : (
              <div className="bg-surface-container p-8 border border-surface-variant relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 w-2 h-full bg-secondary"></div>
                <h3 className="font-headline-sm text-primary mb-1 uppercase tracking-widest">Inquiry Form</h3>
                <p className="font-body-sm text-on-surface-variant mb-6 text-xs italic">
                  Submit details for session {admissionSettings.session}
                </p>

                {status === "success" ? (
                  <div className="py-8 text-center animate-in zoom-in duration-300">
                    <span className="material-symbols-outlined text-4xl text-emerald-600 mb-2">check_circle</span>
                    <p className="font-body-md text-primary font-bold">Inquiry Registered!</p>
                    {leadRefNumber && (
                      <p className="text-xs font-mono font-bold bg-white p-2 border border-slate-200 rounded my-2 text-slate-900">
                        Reference: {leadRefNumber}
                      </p>
                    )}
                    <p className="font-body-sm text-on-surface-variant text-xs mt-1">
                      Our admissions team will contact you shortly.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div className="space-y-1">
                      <label className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest">
                        Student Name *
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        placeholder="Enter student's full name"
                        value={formData.studentName}
                        onChange={(e) => handleFieldChange("studentName", e.target.value)}
                        onBlur={() => handleFieldBlur("studentName")}
                        className={`w-full px-3 py-2.5 bg-surface-container-lowest border outline-none font-body-sm text-sm ${
                          fieldErrors.studentName ? "border-red-500" : "border-surface-variant focus:border-primary"
                        }`}
                      />
                      {fieldErrors.studentName && (
                        <p className="text-red-600 text-[11px] font-medium">{fieldErrors.studentName}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest">
                        Parent Name *
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        placeholder="Enter parent's full name"
                        value={formData.parentName}
                        onChange={(e) => handleFieldChange("parentName", e.target.value)}
                        onBlur={() => handleFieldBlur("parentName")}
                        className={`w-full px-3 py-2.5 bg-surface-container-lowest border outline-none font-body-sm text-sm ${
                          fieldErrors.parentName ? "border-red-500" : "border-surface-variant focus:border-primary"
                        }`}
                      />
                      {fieldErrors.parentName && (
                        <p className="text-red-600 text-[11px] font-medium">{fieldErrors.parentName}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest">
                        Phone *
                      </label>
                      <input
                        required
                        type="tel"
                        inputMode="tel"
                        maxLength={16}
                        placeholder="Enter 10-digit mobile number"
                        value={formData.phone}
                        onChange={(e) => handleFieldChange("phone", e.target.value)}
                        onBlur={() => handleFieldBlur("phone")}
                        className={`w-full px-3 py-2.5 bg-surface-container-lowest border outline-none font-body-sm text-sm ${
                          fieldErrors.phone
                            ? "border-red-500"
                            : phoneCheck?.valid
                            ? "border-emerald-600"
                            : "border-surface-variant focus:border-primary"
                        }`}
                      />
                      {fieldErrors.phone ? (
                        <p className="text-red-600 text-[11px] font-medium">{fieldErrors.phone}</p>
                      ) : phoneCheck?.valid ? (
                        <p className="text-emerald-700 text-[11px] font-medium">Valid: {phoneCheck.formatted}</p>
                      ) : (
                        <p className="text-[10px] text-on-surface-variant/75">10-digit Indian mobile starting with 6–9</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest">
                        Applying for Grade *
                      </label>
                      <select
                        value={formData.grade}
                        onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                        className="w-full px-3 py-2.5 bg-surface-container-lowest border border-surface-variant focus:border-primary outline-none font-body-sm text-sm"
                      >
                        <option>Play Way / P/W (Age 2+ · 2024-25)</option>
                        <option>Nursery (Age 3+ · 2023-24)</option>
                        <option>LKG (Age 4+ · 2022-23)</option>
                        <option>UKG (Age 5+ · 2021-22)</option>
                        <option>Class 1st (Age 6+ · 2020-21)</option>
                        <option>Class 2nd (Age 7+ · 2019-20)</option>
                        <option>Class 3rd to 5th (Age 8+–10+)</option>
                        <option>Class 6th to 8th (Age 11+–13+)</option>
                        <option>Class 9th (Age 14+ · 2012-13)</option>
                        <option>Class 10th (Age 15+ · 2011-12)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest">
                        Message / Query (Optional)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={2000}
                        placeholder="Any additional information"
                        value={formData.message}
                        onChange={(e) => handleFieldChange("message", e.target.value)}
                        onBlur={() => handleFieldBlur("message")}
                        className={`w-full px-3 py-2 bg-surface-container-lowest border outline-none font-body-sm text-sm resize-none ${
                          fieldErrors.message ? "border-red-500" : "border-surface-variant focus:border-primary"
                        }`}
                      />
                      {fieldErrors.message && (
                        <p className="text-red-600 text-[11px] font-medium">{fieldErrors.message}</p>
                      )}
                    </div>

                    {/* Anti-Spam Verification */}
                    <AntiSpamCaptcha onVerify={setIsCaptchaVerified} />

                    <button
                      type="submit"
                      disabled={status === "submitting"}
                      className="w-full bg-primary text-on-primary py-3.5 font-label-caps uppercase tracking-widest hover:bg-secondary transition-all disabled:opacity-50 text-xs font-bold cursor-pointer"
                    >
                      {status === "submitting" ? "Syncing to CRM..." : "Submit Inquiry"}
                    </button>
                    {(status === "error" || errorMessage) && (
                      <p className="text-red-600 text-xs text-center font-bold">
                        {errorMessage || "Error submitting. Please call +91 99994 39422."}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
