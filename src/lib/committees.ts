export const COMMITTEE_DIFFICULTIES = [
  "beginner",
  "intermediate",
  "advanced",
  "press_corps",
  "ad_hoc",
] as const;

export type CommitteeDifficulty = (typeof COMMITTEE_DIFFICULTIES)[number];

export const COMMITTEE_LANGUAGES = ["en", "es", "both"] as const;

export type CommitteeLanguage = (typeof COMMITTEE_LANGUAGES)[number];

export function isCommitteeDifficulty(
  value: string,
): value is CommitteeDifficulty {
  return (COMMITTEE_DIFFICULTIES as readonly string[]).includes(value);
}

export function isCommitteeLanguage(value: string): value is CommitteeLanguage {
  return (COMMITTEE_LANGUAGES as readonly string[]).includes(value);
}

export function committeeDifficultyLabel(value: string | null | undefined) {
  switch (value) {
    case "beginner":
      return "Beginner";
    case "intermediate":
      return "Intermediate";
    case "advanced":
      return "Advanced";
    case "press_corps":
      return "Press Corps (journalists)";
    case "ad_hoc":
      return "Ad Hoc";
    default:
      return "Committee";
  }
}

export function committeeLanguageLabel(value: string | null | undefined) {
  switch (value) {
    case "es":
      return "Spanish";
    case "both":
      return "English & Spanish";
    case "en":
    default:
      return "English";
  }
}

/** Audience hint for specialized committees shown in preference UI. */
export function committeeAudienceNote(committee: {
  name: string;
  difficulty?: string | null;
}): string | null {
  const name = committee.name.trim();
  if (
    committee.difficulty === "press_corps" ||
    /^press\s*corps\b/i.test(name)
  ) {
    return "For journalists / press delegates";
  }
  if (/^ICJ\b/i.test(name) || /International Court of Justice/i.test(name)) {
    return "For mock trial / law";
  }
  return null;
}

export function experienceLevelLabel(value: string | null | undefined) {
  switch (value) {
    case "beginner":
      return "Beginner";
    case "intermediate":
      return "Intermediate";
    case "advanced":
      return "Advanced";
    default:
      return "—";
  }
}
