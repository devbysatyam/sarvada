"use client";

import { useState } from "react";
import AntiSpamCaptcha from "@/components/AntiSpamCaptcha";
import {
  validateContactSubmission,
  validateIndianPhone,
  validatePersonName,
  validateEmail,
  validateMessage,
  validateSubject,
} from "@/lib/validation";
import { SCHOOL_LOCATION } from "@/lib/location";

type ContactField = "name" | "phone" | "email" | "subject" | "message";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "General Inquiry",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");

  const validateSingleField = (field: ContactField, value: string): string | undefined => {
    switch (field) {
      case "name":
        return validatePersonName(value, "Full Name").error;
      case "phone":
        return validateIndianPhone(value).error;
      case "email":
        return validateEmail(value, { required: true }).error;
      case "subject":
        return validateSubject(value).error;
      case "message":
        return validateMessage(value, { required: true, minLength: 10, label: "Message" }).error;
      default:
        return undefined;
    }
  };

  const handleFieldChange = (field: ContactField, value: string) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    if (touched[field] || fieldErrors[field]) {
      const err = validateSingleField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
  };

  const handleBlur = (field: ContactField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateSingleField(field, formData[field]);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const phoneLiveCheck = formData.phone.trim() ? validateIndianPhone(formData.phone) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const allTouched: Record<ContactField, boolean> = {
      name: true,
      phone: true,
      email: true,
      subject: true,
      message: true,
    };
    setTouched(allTouched);

    const validation = validateContactSubmission({
      ...formData,
      requireEmail: true,
      requireMessage: true,
      minMessageLength: 10,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setServerError(Object.values(validation.errors)[0] || "Please fix the errors highlighted above.");
      return;
    }

    if (!isCaptchaVerified) {
      setServerError("Please complete the human verification check before submitting.");
      return;
    }

    setFieldErrors({});
    setStatus("submitting");

    try {
      const response = await fetch("/api/contact/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: validation.data.name,
          phone: validation.data.phone,
          email: validation.data.email,
          subject: validation.data.subject,
          message: validation.data.message,
          formType: "Contacts",
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        throw new Error(data.error || "Failed to send message.");
      }

      setReferenceNumber(data.referenceNumber || "");
      setStatus("success");
      setFormData({ name: "", email: "", phone: "", subject: "General Inquiry", message: "" });
      setTouched({});
      setFieldErrors({});
      setIsCaptchaVerified(false);
    } catch (error: unknown) {
      console.error("Submission error:", error);
      const errMsg = error instanceof Error ? error.message : "";
      setServerError(errMsg || "Failed to send message. Please try again or contact us via phone.");
      setStatus("error");
    }
  };

  return (
    <main className="flex-grow w-full px-margin-mobile md:px-margin-desktop py-space-xl flex flex-col gap-space-xl">
      {/* Header Section */}
      <header className="max-w-4xl mx-auto text-center flex flex-col gap-space-sm py-16">
        <h1 className="font-display-lg text-display-lg text-primary uppercase tracking-tighter">Contact &amp; Locate</h1>
        <p className="font-body-lg text-on-surface-variant max-w-2xl mx-auto">
          We welcome inquiries from prospective families and current parents. Reach out to us for any queries regarding admissions, transportation, or academic support.
        </p>
      </header>

      {/* Main Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter max-w-container-max mx-auto w-full">
        {/* Contact Form Card */}
        <div className="lg:col-span-7 bg-surface-container-lowest p-10 border border-surface-variant shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
          <h2 className="font-headline-sm text-primary mb-8 uppercase tracking-widest">Send us a Message</h2>

          {status === "success" ? (
            <div className="py-20 text-center animate-in fade-in zoom-in duration-500">
              <span className="material-symbols-outlined text-6xl text-primary mb-4">check_circle</span>
              <h3 className="font-headline-md text-primary mb-2">Message Sent!</h3>
              {referenceNumber && (
                <p className="inline-block font-mono text-xs font-bold bg-surface-container px-3 py-1.5 border border-surface-variant rounded mb-3 text-primary">
                  Reference ID: {referenceNumber}
                </p>
              )}
              <p className="font-body-md text-on-surface-variant">
                Thank you for reaching out. Our school office will contact you shortly.
              </p>
              <button
                onClick={() => {
                  setStatus("idle");
                  setReferenceNumber("");
                }}
                className="mt-8 text-primary font-label-caps uppercase tracking-widest underline underline-offset-8 cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Full Name */}
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest block">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    required
                    type="text"
                    maxLength={80}
                    value={formData.name}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    onBlur={() => handleBlur("name")}
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={`w-full px-4 py-4 bg-surface-container border outline-none font-body-sm transition-all ${
                      fieldErrors.name
                        ? "border-red-500 focus:border-red-600"
                        : "border-surface-variant focus:border-primary"
                    }`}
                    placeholder="e.g. Rahul Sharma"
                  />
                  {fieldErrors.name && (
                    <p className="text-red-600 text-xs font-medium">{fieldErrors.name}</p>
                  )}
                </div>

                {/* Phone Number */}
                <div className="space-y-2">
                  <label htmlFor="contact-phone" className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest block">
                    Phone Number *
                  </label>
                  <input
                    id="contact-phone"
                    required
                    type="tel"
                    inputMode="tel"
                    maxLength={16}
                    value={formData.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                    onBlur={() => handleBlur("phone")}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className={`w-full px-4 py-4 bg-surface-container border outline-none font-body-sm transition-all ${
                      fieldErrors.phone
                        ? "border-red-500 focus:border-red-600"
                        : phoneLiveCheck?.valid
                        ? "border-emerald-600 focus:border-emerald-700"
                        : "border-surface-variant focus:border-primary"
                    }`}
                    placeholder="e.g. +91 98765 43210"
                  />
                  {fieldErrors.phone ? (
                    <p className="text-red-600 text-xs font-medium">{fieldErrors.phone}</p>
                  ) : phoneLiveCheck?.valid ? (
                    <p className="text-emerald-700 text-xs font-medium">
                      Valid Indian mobile: {phoneLiveCheck.formatted}
                    </p>
                  ) : (
                    <p className="text-[11px] text-on-surface-variant/80">
                      10-digit Indian mobile starting with 6–9 (optional +91 or 0 prefix)
                    </p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="contact-email" className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest block">
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  required
                  type="email"
                  maxLength={120}
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  onBlur={() => handleBlur("email")}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`w-full px-4 py-4 bg-surface-container border outline-none font-body-sm transition-all ${
                    fieldErrors.email
                      ? "border-red-500 focus:border-red-600"
                      : "border-surface-variant focus:border-primary"
                  }`}
                  placeholder="name@example.com"
                />
                {fieldErrors.email && (
                  <p className="text-red-600 text-xs font-medium">{fieldErrors.email}</p>
                )}
              </div>

              {/* Subject */}
              <div className="space-y-2">
                <label htmlFor="contact-subject" className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest block">
                  Subject *
                </label>
                <select
                  id="contact-subject"
                  value={formData.subject}
                  title="Inquiry Subject"
                  onChange={(e) => handleFieldChange("subject", e.target.value)}
                  onBlur={() => handleBlur("subject")}
                  className="w-full px-4 py-4 bg-surface-container border border-surface-variant focus:border-primary outline-none font-body-sm transition-all appearance-none"
                >
                  <option>General Inquiry</option>
                  <option>Admission Query</option>
                  <option>Transport Issue</option>
                  <option>Fee Related</option>
                </select>
                {fieldErrors.subject && (
                  <p className="text-red-600 text-xs font-medium">{fieldErrors.subject}</p>
                )}
              </div>

              {/* Message */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="contact-message" className="font-label-caps text-[10px] text-on-surface-variant uppercase tracking-widest block">
                    Your Message *
                  </label>
                  <span className="text-[11px] text-on-surface-variant/70">
                    {formData.message.trim().length}/2000 (min 10 chars)
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={2000}
                  value={formData.message}
                  onChange={(e) => handleFieldChange("message", e.target.value)}
                  onBlur={() => handleBlur("message")}
                  aria-invalid={Boolean(fieldErrors.message)}
                  className={`w-full px-4 py-4 bg-surface-container border outline-none font-body-sm transition-all resize-none ${
                    fieldErrors.message
                      ? "border-red-500 focus:border-red-600"
                      : "border-surface-variant focus:border-primary"
                  }`}
                  placeholder="How can we help you today? (minimum 10 characters)"
                />
                {fieldErrors.message && (
                  <p className="text-red-600 text-xs font-medium">{fieldErrors.message}</p>
                )}
              </div>

              {/* Human Verification */}
              <AntiSpamCaptcha onVerify={setIsCaptchaVerified} />

              <button
                type="submit"
                disabled={status === "submitting"}
                className="w-full bg-primary text-on-primary py-5 font-label-caps uppercase tracking-[0.3em] hover:bg-secondary transition-all disabled:opacity-50 cursor-pointer"
              >
                {status === "submitting" ? "Sending..." : "Submit Inquiry"}
              </button>

              {(status === "error" || serverError) && (
                <p className="text-red-600 text-xs text-center font-semibold">
                  {serverError || "Failed to send message. Please try again or contact us via phone."}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Quick Info & Sidebar */}
        <div className="lg:col-span-5 flex flex-col gap-gutter">
          <div className="bg-primary text-on-primary p-10 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-on-primary/5 rounded-full -mr-16 -mt-16"></div>
            <h3 className="font-headline-sm mb-8 uppercase tracking-widest opacity-80">Direct Contact</h3>
            <div className="space-y-8">
              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-secondary">phone_iphone</span>
                <div>
                  <p className="font-label-caps text-[10px] uppercase opacity-60 mb-1">Administrative Help</p>
                  <a href="tel:+919999439422" className="font-headline-sm hover:underline">
                    +91 99994 39422
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-secondary">mail</span>
                <div>
                  <p className="font-label-caps text-[10px] uppercase opacity-60 mb-1">Official Email</p>
                  <a href="mailto:sarvada@ymail.com" className="font-headline-sm hover:underline">
                    sarvada@ymail.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="material-symbols-outlined text-secondary">location_on</span>
                <div>
                  <p className="font-label-caps text-[10px] uppercase opacity-60 mb-1">Campus Address</p>
                  <p className="font-body-md leading-relaxed">
                    A/18 Gali no. 1, Sukkar Bazar,<br />
                    Sadatpur, Karawal Nagar, New Delhi, Delhi 110090
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                    <a
                      href="#find-us-here"
                      className="inline-flex items-center gap-1 text-secondary font-medium hover:underline"
                    >
                      <span>View Campus Map</span>
                      <span className="material-symbols-outlined text-[15px]">arrow_downward</span>
                    </a>
                    <a
                      href={SCHOOL_LOCATION.shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-on-primary/80 hover:text-on-primary hover:underline"
                    >
                      <span>Open in Google Maps</span>
                      <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-low p-10 border border-surface-variant/30">
            <h3 className="font-headline-sm text-primary mb-6 uppercase tracking-widest text-sm">PTA &amp; Visiting Hours</h3>
            <ul className="space-y-4 font-body-sm text-on-surface-variant">
              <li className="flex gap-4">
                <span className="material-symbols-outlined text-primary text-[20px]">groups</span>
                <span>
                  PTA: Last day of every month (<strong className="text-primary">9:00 AM - 12:00 Noon</strong>)
                </span>
              </li>
              <li className="flex gap-4">
                <span className="material-symbols-outlined text-primary text-[20px]">schedule</span>
                <span>
                  School Timings: <strong className="text-primary">7:30 AM - 1:30 PM</strong> (Mon-Sat)
                </span>
              </li>
              <li className="flex gap-4">
                <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
                <span>Office Hours: 8:30 AM - 1:30 PM (Mon-Sat)</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Find Us Here — Interactive Google Map Section */}
      <section
        id="find-us-here"
        aria-labelledby="find-us-here-heading"
        className="max-w-container-max mx-auto w-full mb-16 pt-4 flex flex-col gap-8"
      >
        {/* Centered Editorial Heading & Subtitle matching reference aesthetic */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <h2
            id="find-us-here-heading"
            className="font-headline-md md:font-display-lg text-[36px] md:text-[52px] text-primary leading-tight tracking-tight"
          >
            Find Us Here
          </h2>
          <p className="font-body-md text-on-surface-variant leading-relaxed">
            Located at A/18 Gali no. 1, Sukkar Bazar in Sadatpur, Karawal Nagar, our campus is easily accessible via Karawal Nagar Main Road and Main Nala Road. Use the interactive map to locate our gate, nearby landmarks, and turn-by-turn directions.
          </p>
        </div>

        {/* Rounded Map Card */}
        <div className="relative w-full h-[420px] md:h-[460px] rounded-2xl overflow-hidden bg-surface-container-lowest border border-surface-variant shadow-md">
          {/* Floating Open in Maps & Directions Controls */}
          <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-2">
            <a
              href={SCHOOL_LOCATION.shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-white text-[#1a73e8] font-medium text-xs px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg shadow-md border border-slate-200/90 transition-all hover:shadow-lg"
            >
              <span>Open in Maps</span>
              <span className="material-symbols-outlined text-[15px]">open_in_new</span>
            </a>
            <a
              href={SCHOOL_LOCATION.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#1a73e8] hover:bg-[#1557b0] text-white font-medium text-xs px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg shadow-md transition-all hover:shadow-lg"
            >
              <span className="material-symbols-outlined text-[15px]">directions</span>
              <span>Directions</span>
            </a>
          </div>

          <iframe
            title="Sarvada Modern Secondary School Location Map — A/18 Gali no. 1 Sukkar Bazar, Sadatpur, Karawal Nagar, New Delhi 110090"
            src={SCHOOL_LOCATION.embedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>

        {/* Verified Campus Pin & Nearby Landmark Markings */}
        <div className="bg-surface-container-lowest border border-surface-variant rounded-xl px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-secondary text-[22px] mt-0.5 flex-shrink-0">
              location_on
            </span>
            <div className="space-y-1">
              <p className="font-body-sm font-semibold text-primary">
                {SCHOOL_LOCATION.placeTitle} · {SCHOOL_LOCATION.fullAddress}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                <span className="font-label-caps text-[10px] uppercase tracking-wider text-on-surface-variant/80">
                  Nearby Landmarks &amp; Roads:
                </span>
                {SCHOOL_LOCATION.nearbyRoadsAndLandmarks.map((landmark) => (
                  <span
                    key={landmark}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container text-primary/90 border border-surface-variant/70 text-[11px]"
                  >
                    {landmark}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant flex-shrink-0">
            <span className="font-mono bg-surface-container px-2.5 py-1 rounded border border-surface-variant/70 text-[11px] text-primary">
              {SCHOOL_LOCATION.coordsLabel}
            </span>
            <span className="font-mono bg-surface-container px-2.5 py-1 rounded border border-surface-variant/70 text-[11px] text-primary">
              Plus Code: {SCHOOL_LOCATION.plusCode}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
