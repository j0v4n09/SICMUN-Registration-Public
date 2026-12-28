/**
 * Full Postgres `conference` enum, including committee-only audiences.
 * Schools and delegates register with RegistrationConference only.
 */
export const conferenceEnumValues = [
  "junior",
  "high_school",
  "college",
  "ms_hs",
] as const;

/** Full conference enum as stored in Postgres (includes committee-only MS/HS). */
export type Conference = (typeof conferenceEnumValues)[number];

/** Conferences a school or independent delegate can register for. */
export const registrationConferenceValues = [
  "junior",
  "high_school",
  "college",
] as const;

export type RegistrationConference =
  (typeof registrationConferenceValues)[number];

/**
 * Committee age bands. `college` on a committee means HS + College.
 */
export const committeeAudienceValues = [
  "junior",
  "high_school",
  "ms_hs",
  "college",
] as const;

export type CommitteeAudience = (typeof committeeAudienceValues)[number];

export const CONFERENCES: Record<
  RegistrationConference,
  {
    id: RegistrationConference;
    label: string;
    shortLabel: string;
    description: string;
    grades: readonly string[];
    audience: string;
  }
> = {
  junior: {
    id: "junior",
    label: "SICMUN (MS)",
    shortLabel: "MS",
    description:
      "Middle school conference for grades 6–8. Procedure-friendly committees with stronger coaching support.",
    grades: ["6", "7", "8"],
    audience: "Middle school",
  },
  high_school: {
    id: "high_school",
    label: "SICMUN (HS)",
    shortLabel: "HS",
    description:
      "High school conference for grades 9–12. Advanced debate across General Assembly, crisis, and specialized bodies.",
    grades: ["9", "10", "11", "12"],
    audience: "High school",
  },
  college: {
    id: "college",
    label: "SICMUN (College)",
    shortLabel: "College",
    description:
      "College / university conference. Advanced debate for undergraduate delegates.",
    grades: ["Freshman", "Sophomore", "Junior", "Senior", "Other"],
    audience: "College",
  },
};

/** Labels for the admin committee conference dropdown and preference badges. */
export const COMMITTEE_AUDIENCES: Record<
  CommitteeAudience,
  { id: CommitteeAudience; label: string; shortLabel: string }
> = {
  junior: {
    id: "junior",
    label: "MS",
    shortLabel: "MS",
  },
  high_school: {
    id: "high_school",
    label: "HS",
    shortLabel: "HS",
  },
  ms_hs: {
    id: "ms_hs",
    label: "MS/HS",
    shortLabel: "MS/HS",
  },
  college: {
    id: "college",
    label: "HS + College",
    shortLabel: "HS+College",
  },
};

export function isConference(value: string): value is RegistrationConference {
  return (registrationConferenceValues as readonly string[]).includes(value);
}

export function isCommitteeAudience(value: string): value is CommitteeAudience {
  return (committeeAudienceValues as readonly string[]).includes(value);
}

export function asRegistrationConference(
  value: string | null | undefined,
): RegistrationConference {
  if (value && isConference(value)) return value;
  return "high_school";
}

export function gradesForConference(
  conference: RegistrationConference,
): readonly string[] {
  return CONFERENCES[conference].grades;
}

export function conferenceLabel(conference: string): string {
  if (isConference(conference)) return CONFERENCES[conference].label;
  if (isCommitteeAudience(conference)) {
    return COMMITTEE_AUDIENCES[conference].label;
  }
  return "SICMUN";
}

export function committeeAudienceLabel(
  audience: string | null | undefined,
): string {
  if (audience && isCommitteeAudience(audience)) {
    return COMMITTEE_AUDIENCES[audience].label;
  }
  return "Committee";
}

/** Which committee audiences a registrant of this conference may prefer. */
export function committeeAudiencesForConference(
  conference: RegistrationConference,
): CommitteeAudience[] {
  switch (conference) {
    case "junior":
      return ["junior", "ms_hs"];
    case "high_school":
      return ["high_school", "ms_hs", "college"];
    case "college":
      return ["college"];
    default:
      return [];
  }
}
