import { NextResponse } from "next/server";
import { db, ensureAuth } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { createFirestoreDocument } from "@/lib/firebase-rest";
import { validateContactSubmission } from "@/lib/validation";
import { pushEnquiryToSkool24 } from "@/lib/skool24";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Honeypot check (anti-bot)
    if (body.school_security_honeypot) {
      return NextResponse.json(
        { success: false, error: "Invalid submission" },
        { status: 400 }
      );
    }

    const formType = String(body.formType || "Contacts").trim();
    const isFloatingQuickForm = formType === "FloatingContact";

    // 2. Comprehensive field validation (name, Indian mobile, email, subject, message)
    const validation = validateContactSubmission({
      name: String(body.name || ""),
      phone: String(body.phone || ""),
      email: String(body.email || ""),
      subject: String(body.subject || "General Inquiry"),
      message: String(body.message || ""),
      requireEmail: !isFloatingQuickForm,
      requireMessage: !isFloatingQuickForm,
      minMessageLength: isFloatingQuickForm ? 5 : 10,
    });

    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] || "Please check the highlighted fields.";
      return NextResponse.json(
        {
          success: false,
          error: firstError,
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    const { name, phone, formattedPhone, email, subject, message } = validation.data;
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const referenceNumber = `SMS-CNT-${year}-${rand}`;

    const contactPayload = {
      referenceNumber,
      name,
      phone,
      formattedPhone,
      email,
      subject,
      message,
      formType,
      status: "NEW",
      createdDate: new Date().toISOString(),
    };

    // 3. Persist to Firestore ("contact_inquiries") via REST + SDK fallback
    let docId = "";
    try {
      const restRes = await createFirestoreDocument("contact_inquiries", {
        ...contactPayload,
        createdAt: new Date().toISOString(),
      });
      if (restRes.id) {
        docId = restRes.id;
      }
    } catch (restErr: unknown) {
      const msg = restErr instanceof Error ? restErr.message : String(restErr);
      console.warn("Contact REST persistence note:", msg);
    }

    if (!docId) {
      try {
        await ensureAuth();
        const docRef = await addDoc(collection(db, "contact_inquiries"), {
          ...contactPayload,
          createdAt: serverTimestamp(),
        });
        docId = docRef.id;
      } catch (sdkErr: unknown) {
        const msg = sdkErr instanceof Error ? sdkErr.message : String(sdkErr);
        console.warn("Contact SDK write note:", msg);
      }
    }

    // 4. If Admission-related contact, also push into Skool24 CRM / admissions_leads
    if (/admission/i.test(subject)) {
      try {
        await pushEnquiryToSkool24({
          studentName: name,
          parentName: name,
          phone,
          email,
          referenceNumber,
          notes: `[${formType} - ${subject}] ${message}`.trim(),
        });
      } catch (crmErr: unknown) {
        const msg = crmErr instanceof Error ? crmErr.message : String(crmErr);
        console.warn("Contact CRM sync note:", msg);
      }
    }

    // 5. Optional Google Apps Script Webhook forwarding
    const webhookUrl = process.env.NEXT_PUBLIC_GOOGLE_WEBHOOK_URL || "";
    if (webhookUrl && webhookUrl.startsWith("http")) {
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contactPayload,
        }),
      }).catch((err) => console.warn("Contact webhook forwarding note:", err));
    }

    return NextResponse.json({
      success: true,
      referenceNumber,
      docId: docId || undefined,
      message: `Thank you, ${name}! Your message has been received (Ref: ${referenceNumber}).`,
    });
  } catch (error: unknown) {
    console.error("Contact submission API error:", error);
    const errMsg = error instanceof Error ? error.message : "Failed to process contact submission.";
    return NextResponse.json(
      {
        success: false,
        error: errMsg,
      },
      { status: 500 }
    );
  }
}
