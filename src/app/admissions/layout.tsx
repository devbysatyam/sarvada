import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admissions Open 2027-28 | Nursery to Class XII | Sarvada Modern School",
  description: "Apply now for admissions at Sarvada Modern School, Karawal Nagar, Delhi. Nursery to Class XII admissions open for 2027-28. CBSE-affiliated, 54 years of educational excellence. Official schedule, age criteria, required documents, and 100-point scale.",
  keywords: ["Sarvada admissions", "school admission Delhi 2027", "nursery admission Karawal Nagar 2027-28", "CBSE school admission", "best school admission North East Delhi", "Sarvada Modern School fees"],
  alternates: { canonical: "/admissions" },
  openGraph: {
    title: "Admissions Open 2027-28 | Sarvada Modern School",
    description: "Join Sarvada Modern School — 54 years of CBSE educational excellence in North East Delhi. Nursery to Class XII Admissions 2027-28.",
    url: "https://sarvadamodernschool.com/admissions",
    type: "website",
  },
};

export default function AdmissionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
