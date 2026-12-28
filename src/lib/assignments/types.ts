import type { Conference } from "@/lib/conferences";

export type AssignmentBoardDelegate = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  schoolId: string | null;
  schoolName: string | null;
  experienceLevel: "beginner" | "intermediate" | "advanced" | null;
  preferences: Array<{ committeeId: string; rank: number }>;
  assignedCommitteeId: string | null;
  assignedCountryId: string | null;
  isManualOverride: boolean;
};

export type AssignmentBoardCountry = {
  id: string;
  name: string;
};

export type AssignmentBoardCommittee = {
  id: string;
  name: string;
  capacity: number;
  chairName: string | null;
  countries: AssignmentBoardCountry[];
};

export type AssignmentBoard = {
  conference: Conference;
  committees: AssignmentBoardCommittee[];
  delegates: AssignmentBoardDelegate[];
  /** Countries already packaged to schools (keep free for direct assign). */
  schoolHeldCountryIds: string[];
};
