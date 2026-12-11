"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { subscribePublicAdmissionSettings } from "@/lib/public-firestore";
import AntiSpamCaptcha from "@/components/AntiSpamCaptcha";
import { validateIndianPhone, validatePersonName, validateChildDOB, validateMessage } from "@/lib/validation";
import { AGE_ELIGIBILITY_CHART_2027_28, evaluateAgeEligibility } from "@/lib/admission-knowledge";

const WEBHOOK_URL = process.env.NEXT_PUBLIC_GOOGLE_WEBHOOK_URL || "";
const PHONE = "+919999439422";
const PHONE_DISPLAY = "+91 99994 39422";
const BASE_URL = "https://sarvadamodernschool.com";

type Status = "idle" | "submitting" | "success" | "error";

// Floating decorative elements
const FLOATERS = [
  { emoji: "⭐", size: "text-5xl", top: "8%",  left: "5%",  delay: "0s",    dur: "6s"  },
  { emoji: "🌟", size: "text-3xl", top: "15%", left: "88%", delay: "1s",    dur: "7s"  },
  { emoji: "🎈", size: "text-4xl", top: "25%", left: "92%", delay: "0.5s",  dur: "5s"  },
  { emoji: "☁️", size: "text-5xl", top: "40%", left: "2%",  delay: "2s",    dur: "8s"  },
  { emoji: "🌈", size: "text-3xl", top: "60%", left: "90%", delay: "1.5s",  dur: "6s"  },
  { emoji: "✨", size: "text-4xl", top: "70%", left: "4%",  delay: "0.8s",  dur: "7s"  },
  { emoji: "🎀", size: "text-3xl", top: "80%", left: "85%", delay: "2.5s",  dur: "5.5s"},
  { emoji: "🌸", size: "text-4xl", top: "90%", left: "8%",  delay: "1.2s",  dur: "6.5s"},
];

export default function NurseryEnquiryPage() {
  const [session, setSession] = useState("2027-28");
  const [deadline, setDeadline] = useState("28th Dec 2026 (by 11:00 AM)");
  const [status, setStatus] = useState<Status>("idle");
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [refNumber, setRefNumber] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({
    parentName: "",
    childName: "",
    childDOB: "",
    phone: "",
    classApplying: "Nursery (Age 3+ · 2023-24)",
    message: "",
  });

  const dobSuggestion = form.childDOB
    ? evaluateAgeEligibility(form.childDOB, form.classApplying, 2027)
    : null;
  const nurseryChartRows = AGE_ELIGIBILITY_CHART_2027_28.filter((r) => r.minAgeYears >= 2 && r.minAgeYears <= 6);

  const validateField = (key: string, val: string): string | undefined => {
    if (key === "parentName") return validatePersonName(val, "Parent / Guardian Name").error;
    if (key === "childName") return validatePersonName(val, "Child's Name").error;
    if (key === "childDOB") return validateChildDOB(val, { required: true, minAgeYears: 1.5, maxAgeYears: 9 }).error;
    if (key === "phone") return validateIndianPhone(val).error;
    if (key === "message") return validateMessage(val, { required: false, minLength: 2, label: "Message" }).error;
    return undefined;
  };

  const handleFieldChange = (key: keyof typeof form, val: string) => {
    setForm((f) => ({ ...f, [key]: val }));
    if (touched[key] || fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: validateField(key, val) || "" }));
    }
  };

  const handleFieldBlur = (key: keyof typeof form) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setFieldErrors((prev) => ({ ...prev, [key]: validateField(key, form[key]) || "" }));
  };

  const phoneCheck = form.phone.trim() ? validateIndianPhone(form.phone) : null;
  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    return subscribePublicAdmissionSettings((d) => {
      if (d.session)  setSession(d.session);
      if (d.deadline) setDeadline(d.deadline);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setTouched({ parentName: true, childName: true, childDOB: true, phone: true, message: true });

    const pRes = validatePersonName(form.parentName, "Parent / Guardian Name");
    const cRes = validatePersonName(form.childName, "Child's Name");
    const dRes = validateChildDOB(form.childDOB, { required: true, minAgeYears: 1.5, maxAgeYears: 9 });
    const phRes = validateIndianPhone(form.phone);
    const mRes = validateMessage(form.message, { required: false, minLength: 2, label: "Message" });

    const errs: Record<string, string> = {};
    if (!pRes.valid && pRes.error) errs.parentName = pRes.error;
    if (!cRes.valid && cRes.error) errs.childName = cRes.error;
    if (!dRes.valid && dRes.error) errs.childDOB = dRes.error;
    if (!phRes.valid && phRes.error) errs.phone = phRes.error;
    if (!mRes.valid && mRes.error) errs.message = mRes.error;

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMessage(Object.values(errs)[0]);
      setStatus("error");
      return;
    }

    if (!isCaptchaVerified) {
      setErrorMessage("Please complete the human verification question below.");
      setStatus("error");
      return;
    }

    setFieldErrors({});
    setStatus("submitting");
    try {
      const res = await fetch("/api/enquiry/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: cRes.sanitized,
          parentName: pRes.sanitized,
          childDOB: dRes.sanitized,
          phone: phRes.normalized,
          grade: form.classApplying,
          message: mRes.sanitized,
          source: "Nursery_Landing_Page",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        throw new Error(data.error || "Submission failed. Please try again.");
      }

      setRefNumber(data.referenceNumber || "");
      setStatus("success");
      setForm({ parentName: "", childName: "", childDOB: "", phone: "", classApplying: "Nursery (Age 3+ · 2023-24)", message: "" });
      setTouched({});
      setFieldErrors({});
    } catch (err: any) {
      console.error("Nursery form error:", err);
      setErrorMessage(err.message || "Something went wrong.");
      setStatus("error");
    }
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-18px) rotate(5deg); }
          66% { transform: translateY(-8px) rotate(-3deg); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes confetti-fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(80px) rotate(360deg); opacity: 0; }
        }
        .floater { animation: float var(--dur, 6s) ease-in-out infinite; animation-delay: var(--delay, 0s); }
        .wiggle  { animation: wiggle 2s ease-in-out infinite; }
        .confetti-piece { animation: confetti-fall 2s ease-out forwards; }
      `}</style>

      {/* ── HERO ──────────────────────────────────────────── */}
      <section
        className="relative min-h-[90vh] flex flex-col items-center justify-center overflow-hidden px-6 py-24"
        style={{ background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 40%, #d1fae5 100%)" }}
      >
        {/* Floating decorators */}
        {FLOATERS.map((f, i) => (
          <span
            key={i}
            className={`absolute ${f.size} select-none pointer-events-none floater opacity-70`}
            style={{ top: f.top, left: f.left, "--delay": f.delay, "--dur": f.dur } as any}
          >
            {f.emoji}
          </span>
        ))}

        {/* Big star badge */}
        <div className="relative z-10 mb-6 wiggle">
          <div className="w-24 h-24 rounded-full flex items-center justify-center text-5xl shadow-xl"
            style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }}>
            🌟
          </div>
        </div>

        <div className="relative z-10 text-center max-w-3xl mx-auto">
          <p className="text-sm font-bold uppercase tracking-[0.3em] mb-4"
            style={{ color: "#92400e" }}>
            Sarvada Modern School · Admissions {session}
          </p>
          <h1 className="font-bold leading-tight mb-6"
            style={{ fontSize: "clamp(2.2rem, 7vw, 4rem)", color: "#1c1917", lineHeight: 1.1 }}>
            Give Your Little One the{" "}
            <span style={{ color: "#d97706" }}>Best Start</span>{" "}
            in Life 🌈
          </h1>
          <p className="text-lg mb-3 max-w-xl mx-auto" style={{ color: "#57534e" }}>
            Nurturing curious minds at Playgroup, Nursery & KG level.
            Where learning feels like playing! 🎨📚
          </p>
          <p className="text-sm font-semibold mb-4" style={{ color: "#dc2626" }}>
            ⏰ Last date: {deadline} · Limited seats available!
          </p>
          <div className="mb-8 inline-block max-w-2xl mx-auto rounded-2xl border border-amber-300 bg-white/85 backdrop-blur-sm px-5 py-3.5 text-left text-xs text-stone-700 shadow-sm space-y-1">
            <p className="font-bold text-amber-900">
              Pre-School (Nursery) Official Notice ({session}):
            </p>
            <p>• <strong>Age Criteria:</strong> 3+ as on 31st March 2027 (Children born between 01/04/2023 to 31/03/2024)</p>
            <p>• <strong>Forms &amp; Submission:</strong> 1st Dec – 28th Dec 2026 (9:00 AM – 11:00 AM, Primary School Building)</p>
            <p>• <strong>First Merit List:</strong> 20/01/2027 · <strong>EWS Seat:</strong> As per Government Norms</p>
            <p>
              • <a href="/admission-form.pdf" download className="font-bold text-amber-700 underline hover:text-amber-900">Download Registration Form (PDF)</a> · Self-attested document copies required at submission.
            </p>
            <div className="pt-2 mt-2 border-t border-amber-200/70 grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center">
              {nurseryChartRows.map((row) => (
                <div key={row.key} className="rounded-lg bg-amber-50 border border-amber-200/80 px-2 py-1">
                  <span className="block font-bold text-amber-900">{row.shortLabel} ({row.minAgeYears}+)</span>
                  <span className="block text-[10px] text-stone-600">{row.birthYearBand}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={scrollToForm}
              className="px-10 py-4 rounded-full text-white font-bold text-base shadow-xl hover:scale-105 transition-transform"
              style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
            >
              ✍️ Fill Enquiry Form
            </button>
            <a
              href={`tel:${PHONE}`}
              className="px-10 py-4 rounded-full font-bold text-base border-2 hover:scale-105 transition-transform"
              style={{ borderColor: "#10b981", color: "#059669", background: "#f0fdf4" }}
            >
              📞 Call Us Now
            </a>
          </div>
        </div>

        {/* Wave bottom */}
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 80" preserveAspectRatio="none">
          <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white" />
        </svg>
      </section>

      {/* ── WHY SARVADA ───────────────────────────────────── */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-4xl mx-auto text-center mb-12">
          <h2 className="text-3xl font-bold mb-3" style={{ color: "#1c1917" }}>
            Why Parents Love Sarvada 💛
          </h2>
          <p style={{ color: "#78716c" }}>Delhi's trusted school since 1972 — 54 years of nurturing young minds</p>
        </div>
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { emoji: "🏫", title: "Safe & Joyful Campus", desc: "Bright, secure, child-friendly environment with dedicated play areas and activity rooms." },
            { emoji: "👩‍🏫", title: "Caring Teachers", desc: "Experienced, trained educators who treat every child with warmth and individual attention." },
            { emoji: "🎨", title: "Play-Based Learning", desc: "Activity-based curriculum that makes learning fun through art, music, stories & more." },
          ].map(item => (
            <div key={item.title} className="text-center p-8 rounded-2xl border-2 hover:shadow-lg transition-shadow"
              style={{ borderColor: "#fde68a", background: "#fffbeb" }}>
              <div className="text-5xl mb-4">{item.emoji}</div>
              <h3 className="font-bold text-lg mb-2" style={{ color: "#1c1917" }}>{item.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "#78716c" }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ENQUIRY FORM ──────────────────────────────────── */}
      <section
        id="form"
        ref={formRef}
        className="py-16 px-6 scroll-mt-24"
        style={{ background: "linear-gradient(135deg, #fef3c7 0%, #ecfdf5 100%)" }}
      >
        <div className="max-w-xl mx-auto">
          {/* Form card */}
          <div className="rounded-3xl shadow-2xl overflow-hidden" style={{ background: "white" }}>
            {/* Card header */}
            <div className="px-8 py-7 text-center"
              style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
              <div className="text-4xl mb-2">🎒</div>
              <h2 className="text-2xl font-bold text-white">Admission Enquiry</h2>
              <p className="text-amber-100 text-sm mt-1">Playgroup · Nursery · KG · Class 1 · Session {session}</p>
            </div>

            {/* Form body */}
            <div className="px-8 py-8">
              {status === "success" ? (
                <div className="text-center py-10">
                  <div className="text-6xl mb-4">🎉</div>
                  <h3 className="text-2xl font-bold mb-2" style={{ color: "#059669" }}>
                    Enquiry Submitted!
                  </h3>
                  {refNumber && (
                    <p className="inline-block text-xs font-mono font-bold px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg mb-3">
                      Reference ID: {refNumber}
                    </p>
                  )}
                  <p style={{ color: "#57534e" }} className="mb-6">
                    Our admissions team will call you within 24 hours. Your details have been registered!
                  </p>
                  <button
                    onClick={() => { setStatus("idle"); setIsCaptchaVerified(false); }}
                    className="px-8 py-3 rounded-full text-white font-bold cursor-pointer"
                    style={{ background: "#f59e0b" }}
                  >
                    Submit Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {[
                    { label: "Parent / Guardian Name *", key: "parentName", type: "text", placeholder: "Your full name" },
                    { label: "Child's Name *",           key: "childName",  type: "text", placeholder: "Child's full name" },
                    { label: "Child's Date of Birth *",  key: "childDOB",   type: "date", placeholder: "" },
                    { label: "Phone Number *",           key: "phone",      type: "tel",  placeholder: "+91 98765 43210" },
                  ].map(field => {
                    const err = fieldErrors[field.key];
                    const isPhoneOk = field.key === "phone" && phoneCheck?.valid;
                    return (
                    <div key={field.key}>
                      <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "#92400e" }}>
                        {field.label}
                      </label>
                      <input
                        required
                        type={field.type}
                        inputMode={field.type === "tel" ? "tel" : undefined}
                        maxLength={field.key === "phone" ? 16 : 80}
                        placeholder={field.placeholder}
                        value={(form as any)[field.key]}
                        onChange={e => handleFieldChange(field.key as keyof typeof form, e.target.value)}
                        onBlur={() => handleFieldBlur(field.key as keyof typeof form)}
                        className="w-full px-4 py-3 rounded-xl border-2 text-sm outline-none transition-colors"
                        style={{
                          borderColor: err ? "#dc2626" : isPhoneOk ? "#059669" : "#fde68a",
                          background: "#fffbeb"
                        }}
                        onFocus={e => { if (!err) e.target.style.borderColor = "#f59e0b"; }}
                      />
                      {err ? (
                        <p className="text-red-600 text-xs font-medium mt-1">{err}</p>
                      ) : isPhoneOk ? (
                        <p className="text-emerald-700 text-xs font-medium mt-1">Valid: {phoneCheck.formatted}</p>
                      ) : field.key === "phone" ? (
                        <p className="text-[11px] text-amber-800/70 mt-1">10-digit Indian mobile starting with 6–9</p>
                      ) : null}
                    </div>
                  )})}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "#92400e" }}>
                      Applying For *
                    </label>
                    <select
                      value={form.classApplying}
                      onChange={e => setForm(f => ({ ...f, classApplying: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border-2 text-sm outline-none"
                      style={{ borderColor: "#fde68a", background: "#fffbeb" }}
                    >
                      {["Play Way / P/W (Age 2+ · 2024-25)", "Nursery (Age 3+ · 2023-24)", "LKG (Age 4+ · 2022-23)", "UKG (Age 5+ · 2021-22)", "Class 1st (Age 6+ · 2020-21)"].map(c => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    {dobSuggestion && dobSuggestion.status !== "INVALID_DOB" && (
                      <div
                        className={`mt-2 p-3 rounded-xl border text-xs space-y-1 ${
                          dobSuggestion.eligible
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : "bg-amber-50 border-amber-300 text-amber-950"
                        }`}
                      >
                        <p className="font-bold">
                          Age on 31/03/2027: {dobSuggestion.calculatedAge.formatted}
                        </p>
                        {dobSuggestion.suggestedClass ? (
                          <p>
                            Suggested Class: <strong>{dobSuggestion.suggestedClass}</strong> ({dobSuggestion.suggestedBirthYearBand} · Born {dobSuggestion.suggestedDobWindow})
                          </p>
                        ) : (
                          <p>{dobSuggestion.message}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "#92400e" }}>
                      Any Questions? (Optional)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Write any questions or special requirements..."
                      value={form.message}
                      onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border-2 text-sm outline-none resize-none"
                      style={{ borderColor: "#fde68a", background: "#fffbeb" }}
                    />
                  </div>

                  {/* Anti-Spam Verification */}
                  <AntiSpamCaptcha onVerify={setIsCaptchaVerified} />

                  {status === "error" && (
                    <p className="text-red-600 text-sm text-center font-medium">
                      {errorMessage || `Something went wrong. Please call us directly at ${PHONE_DISPLAY}`}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === "submitting" || !isCaptchaVerified}
                    className="w-full py-4 rounded-full text-white font-bold text-base shadow-lg hover:scale-[1.02] transition-transform disabled:opacity-60 disabled:scale-100 cursor-pointer"
                    style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
                  >
                    {status === "submitting" ? "⏳ Syncing to CRM..." : "🚀 Submit Enquiry"}
                  </button>

                  <p className="text-center text-xs" style={{ color: "#a8a29e" }}>
                    Or call us directly —
                    <a href={`tel:${PHONE}`} className="font-bold ml-1" style={{ color: "#d97706" }}>
                      {PHONE_DISPLAY}
                    </a>
                  </p>
                </form>
              )}
            </div>
          </div>

          {/* Trust badges */}
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[
              { emoji: "🏅", label: "Since 1972" },
              { emoji: "🎓", label: "CBSE Affiliated" },
              { emoji: "👨‍👩‍👧", label: "1500+ Students" },
            ].map(b => (
              <div key={b.label} className="bg-white rounded-xl p-4 shadow-sm">
                <div className="text-2xl mb-1">{b.emoji}</div>
                <p className="text-xs font-bold" style={{ color: "#57534e" }}>{b.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT STRIP ─────────────────────────────────── */}
      <section className="py-10 px-6 text-center" style={{ background: "#1c1917", color: "white" }}>
        <p className="text-sm font-bold uppercase tracking-widest mb-2" style={{ color: "#fbbf24" }}>
          📍 Visit Us
        </p>
        <p className="mb-4 text-white/80 text-sm">
          A/18 Gali No. 1, Sukkar Bazar, Sadatpur, Karawal Nagar, New Delhi — 110090
        </p>
        <a
          href={`tel:${PHONE}`}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-full font-bold text-sm hover:scale-105 transition-transform"
          style={{ background: "#f59e0b", color: "#1c1917" }}
        >
          📞 {PHONE_DISPLAY}
        </a>
        <p className="mt-4 text-white/40 text-xs">
          Mon–Sat, 8:00 AM – 2:30 PM
        </p>
      </section>
    </div>
  );
}
