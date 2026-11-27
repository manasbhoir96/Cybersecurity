export interface SamplePreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  filename: string;
  content: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'support-log',
    label: 'Support Ticket & Server Log',
    shortLabel: 'Support Log',
    description: 'Emails, IPv4/IPv6, invalid IPv4 (999.999.1.1), Luhn-valid card & decoy 16-digit tracking ID',
    filename: 'support_ticket_log.txt',
    content: `[2026-11-27 09:14:22 UTC] TICKET #INC-4092 | Priority: HIGH
Reporter: rohan.mehta@finops-cloud.io | Callback: +91 98765-43210
Client Edge IP: 192.168.14.88 | Bastion IPv6: 2001:0db8:85a3::8a2e:0370:7334
Corrupted Header IP (should NOT flag): 999.999.1.1

--- Payment Gateway Trace ---
Customer Card Charged: 4532-0151-1283-0366 (Luhn Validated)
Decoy Order Tracking ID (16 digits, fails Luhn): 8472-9104-3318-5521
Backup Support Line: +1 (415) 555-0199
Escalated To: secops-oncall@finops-cloud.io from 10.0.4.21`,
  },
  {
    id: 'hr-kyc',
    label: 'HR Resume & KYC Dump',
    shortLabel: 'HR & KYC',
    description: 'Indian PAN, 12-digit Aadhaar formats, mobile numbers, and candidate emails',
    filename: 'kyc_onboarding_batch.csv',
    content: `candidate_name,email,phone,pan_number,aadhaar_id,login_ip
"Priya Deshmukh",priya.deshmukh@techmail.in,+91 98201 77412,ABCDE1234F,5482 9103 7741,172.16.42.19
"Vikram Nair",vikram.nair94@outlook.com,9845011223,BGLPS9821K,7821-4409-1123,192.168.1.105
"Meera Iyer",meera.iyer@enterprise.co.in,+919900123456,CXZPM4410R,3290 6618 4029,10.12.88.4`,
  },
  {
    id: 'clinical-note',
    label: 'Clinical / Patient Note',
    shortLabel: 'Clinical Note',
    description: 'Recurring patient identifiers to demonstrate 1-to-1 Consistent Pseudonymization',
    filename: 'clinical_intake_note.txt',
    content: `CLINICAL INTAKE SUMMARY — OUTPATIENT TELEMETRY
Patient Contact: ananya.sharma@medmail.org | Mobile: +91 98201 44510
Aadhaar KYC Ref: 6391 8204 5512 | Terminal IP: 172.16.254.1

Attending Physician: dr.kapoor@apollo-clinic.in
Follow-up Dispatch: Lab reports will be emailed to ananya.sharma@medmail.org.
SMS alert queued for +919820144510 (same patient) and dr.kapoor@apollo-clinic.in.
Billing Verification: Aadhaar 6391-8204-5512 matched on Terminal IP 172.16.254.1.`,
  },
];
