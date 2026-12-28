/** Check payment + tax form details for Example Organizer LLC. */
export const CHECK_PAYEE = {
  name: "Example Organizer LLC",
  street: "123 Example St",
  cityStateZip: "Example City, TX 00000",
} as const;

export const W9_FORM_PATH = "/documents/sample-w9.pdf";

export const CHECK_PAYEE_LINES = [
  CHECK_PAYEE.name,
  CHECK_PAYEE.street,
  CHECK_PAYEE.cityStateZip,
] as const;

export function formatCheckPayeeAddress() {
  return CHECK_PAYEE_LINES.join("\n");
}

export const CASH_NOT_ACCEPTED =
  "We do not accept cash. Checks or card only.";

export const CHECK_RECEIVED_NOTE =
  "Your registration stays pending until the check arrives. Staff will mark it accepted on the admin dashboard once it is received and processed.";
