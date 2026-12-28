export type SponsorContact = {
  name: string;
  email: string;
  phone: string;
};

export const EMPTY_SPONSOR_CONTACT: SponsorContact = {
  name: "",
  email: "",
  phone: "",
};

export function normalizeSponsorContacts(value: unknown): SponsorContact[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string") {
      const name = item.trim();
      return name ? [{ name, email: "", phone: "" }] : [];
    }
    if (!item || typeof item !== "object") return [];
    const row = item as { name?: unknown; email?: unknown; phone?: unknown };
    const contact = {
      name: typeof row.name === "string" ? row.name.trim() : "",
      email: typeof row.email === "string" ? row.email.trim() : "",
      phone: typeof row.phone === "string" ? row.phone.trim() : "",
    };
    return contact.name || contact.email || contact.phone ? [contact] : [];
  });
}

export function cleanSponsorContacts(
  sponsors: Array<{ name: string; email?: string; phone?: string }>,
): SponsorContact[] {
  return sponsors.map((sponsor) => ({
    name: sponsor.name.trim(),
    email: (sponsor.email ?? "").trim(),
    phone: (sponsor.phone ?? "").trim(),
  }));
}

export function formatSponsorContactLine(contact: SponsorContact) {
  return [contact.name, contact.email, contact.phone].filter(Boolean).join(" · ");
}
