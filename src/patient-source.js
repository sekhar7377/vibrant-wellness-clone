// Where a patient's reports come from.
//
// Today: the portal opens the bundled sample reports (lab-data.js), one per body figure.
// Next: the patient signs in with their mobile number and a one-time code, and the portal
// loads every report the lab holds for that number. Only this file needs to change:
//   1. requestOtp(mobile)        -> ask the lab's system to send a code to +91 <mobile>
//   2. verifyOtp(mobile, code)   -> returns a session for that patient
//   3. loadPatientReports(session) -> returns the list below, newest first, with each
//      report's package, values and earlier visits in the same shape as lab-data.js.
// The sign-in screen (index.html #signin) is already in place and shows when the page
// is opened with ?signin, or from "Preview sign-in" in the report summary.

export const AUTH_READY = false;

export async function requestOtp(/* mobile */) {
  throw new Error('Mobile sign-in is not connected yet.');
}

export async function verifyOtp(/* mobile, code */) {
  throw new Error('Mobile sign-in is not connected yet.');
}

// Sample session: three demo patients. Each report says which body figure to show.
export async function loadPatientReports() {
  return [
    { id: 'ananya', body: 'female', sample: true },
    { id: 'rahul', body: 'male', sample: true },
    { id: 'srinivas', body: 'male', sample: true }
  ];
}

export function validMobile(v) { return /^[6-9]\d{9}$/.test(String(v || '').replace(/\D/g, '')); }
