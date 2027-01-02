export const DIETARY_OPTIONS = [
  { value: "None", label: "None" },
  { value: "Vegetarian", label: "Vegetarian" },
  { value: "Vegan", label: "Vegan" },
  { value: "Gluten-free", label: "Gluten-free" },
  { value: "Nut allergy", label: "Nut allergy" },
  { value: "Dairy-free", label: "Dairy-free" },
  { value: "Halal", label: "Halal" },
  { value: "Kosher", label: "Kosher" },
  { value: "Other", label: "Other" },
] as const;

export const DIETARY_OTHER = "Other";

/** Split stored dietary string into preset + custom other text. */
export function parseDietaryValue(stored: string | null | undefined): {
  selection: string;
  otherText: string;
} {
  const value = (stored ?? "").trim();
  if (!value) return { selection: "None", otherText: "" };
  const preset = DIETARY_OPTIONS.find(
    (opt) => opt.value !== DIETARY_OTHER && opt.value === value,
  );
  if (preset) return { selection: preset.value, otherText: "" };
  if (value.startsWith("Other:")) {
    return { selection: DIETARY_OTHER, otherText: value.slice(6).trim() };
  }
  // Old free-text answers count as Other
  return { selection: DIETARY_OTHER, otherText: value };
}

export function composeDietaryValue(selection: string, otherText: string) {
  if (!selection || selection === "None") return "";
  if (selection === DIETARY_OTHER) {
    const trimmed = otherText.trim();
    return trimmed ? `Other: ${trimmed}` : "Other";
  }
  return selection;
}
