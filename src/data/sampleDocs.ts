import type { SampleDocument } from "../types/privacy";

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: "support-ticket",
    label: "Support Escalation",
    category: "support",
    title: "Production Auth Outage Ticket",
    description: "Contains customer email, phone, IP address, and leaked live API key",
    content: `Priority: P1 Escalation
Customer: Priya Sharma (priya.sharma@acme-fintech.io | +1-415-890-4421)
Account Org: Acme FinTech Holdings

Hi Support Team,
Our checkout webhook started failing with 401 Unauthorized after rotating credentials at 14:20 UTC from server 192.168.42.18.
Here is the failing authorization header we tested in staging:
Authorization: Bearer sk_demo_51N9xYzAbCdEfGhIjKlMnOpQrStUvWxYz123456

Please check why billing webhooks for Priya Sharma (DOB: 04/19/1991) are rejected and reply with an executive incident update we can forward to Acme FinTech leadership.`,
  },
  {
    id: "healthcare-intake",
    label: "Patient Intake",
    category: "healthcare",
    title: "Cardiology Follow-up Note",
    description: "Contains patient name, SSN, MRN, DOB, phone, and address",
    content: `Patient Name: Marcus Vance
DOB: 1978-11-03 | SSN: 123-45-6789 | MRN: MED-884920
Phone: (312) 555-0194 | Email: mvance78@mail.com
Address: 742 Evergreen Terrace, Apt 4B, Chicago, IL

Clinical Summary:
Patient reports intermittent mild chest tightness during morning walks over the past 10 days. Currently taking Lisinopril 10mg daily. Referred by Dr. Elena Rostova at Northwestern Clinic.
Request: Summarize clinical follow-up steps and draft a polite appointment reminder message without exposing protected health identifiers.`,
  },
  {
    id: "legal-nda",
    label: "Vendor NDA Clause",
    category: "legal",
    title: "Mutual NDA & Indemnity Review",
    description: "Contains signatory names, corporate entities, and banking/tax details",
    content: `MUTUAL NON-DISCLOSURE AGREEMENT EXCERPT
Between: Northstar Robotics Inc. ("Discloser", represented by Jonathan Mercer, j.mercer@northstar.ai)
And: Meridian Cloud Partners LLC ("Recipient", Tax ID: 94-3829104, represented by Hannah Kim).

Clause 7 (Liability & Survival):
Recipient shall indemnify Discloser without cap for any indirect, consequential, or punitive damages arising from accidental disclosure, and confidentiality obligations shall survive indefinitely in perpetuity. Governing venue shall be Zurich, Switzerland with 48-hour mandatory injunctive notice sent to +41-44-555-0182.
Note: Wire escrow retainer $45,000 to account ending in 4532-8910-2219-8841.`,
  },
  {
    id: "hr-candidate",
    label: "HR Candidate Brief",
    category: "hr",
    title: "Staff Engineer Interview Debrief",
    description: "Contains candidate PII, compensation details, and referee contact",
    content: `Candidate: David Okafor (david.okafor@devmail.org, +44 7700 900412)
Location: 22 Bishopsgate, London, UK
Current Employer: Barclays Digital | Target Compensation: £185,000 base + equity

Panel Notes:
Strong system design and distributed consensus depth. Reference check completed with former manager Sarah Jenkins (s.jenkins@barclays-example.com). Candidate flagged a 90-day non-compete clause ending March 2027.
Task: Produce a bias-free hiring committee summary and identify legal/onboarding risks before issuing an offer.`,
  },
];
