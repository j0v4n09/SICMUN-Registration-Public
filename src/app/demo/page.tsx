"use client";

import { AssignmentBoard } from "@/features/admin/components/assignment-board";

/** The real admin assignment board, filled with made-up delegates. No login or database needed. */
const COMMITTEES: Array<[string, number]> = [
  ["General Assembly", 8],
  ["Security Council", 5],
  ["World Health Org", 8],
  ["Human Rights Council", 8],
  ["Historical Crisis", 5],
];

const NAMES =
  "Ava Ben Cora Dev Elle Finn Gia Hugo Iris Jay Kira Leo Mia Nico Opal Pax Quinn Remy Sana Theo Uma Vik Wren Xander Yara Zane".split(
    " ",
  );

const RANKINGS = [
  [1, 4, 0], [1, 0, 2], [4, 1, 3], [1, 4, 2], [0, 2, 3], [1, 3, 4], [4, 1, 0],
  [1, 2, 0], [2, 3, 0], [4, 1, 2], [1, 4, 3], [3, 0, 2], [1, 4, 0],
];

const LEVELS = ["beginner", "intermediate", "advanced"] as const;
const COUNTRIES = ["France", "Kenya", "Brazil", "Japan", "India", "Mexico", "Ghana", "Chile"];

const delegates = NAMES.map((firstName, i) => ({
  id: `d${i}`,
  firstName,
  lastName: `${String.fromCharCode(65 + i)}. (demo)`,
  email: "demo@example.com",
  schoolId: `s${i % 5}`,
  schoolName: `Demo School ${(i % 5) + 1}`,
  experienceLevel: LEVELS[i % 3],
  preferences: RANKINGS[i % RANKINGS.length].map((c, k) => ({
    committeeId: `c${c}`,
    rank: k + 1,
  })),
  assignedCommitteeId: null,
  assignedCountryId: null,
  isManualOverride: false,
}));

const committees = COMMITTEES.map(([name, capacity], i) => ({
  id: `c${i}`,
  name,
  capacity,
  chairName: null,
  countries: COUNTRIES.map((country, k) => ({ id: `c${i}-${k}`, name: country })),
}));

export default function DemoPage() {
  return (
    <main className="mx-auto max-w-[1700px] p-6 sm:p-10">
      <p className="mb-6 text-sm text-muted-foreground">
        Demo with made-up delegates. Click Auto-assign, or drag cards between
        committees. Saving is turned off without a database.
      </p>
      <AssignmentBoard
        initialBoard={{
          conference: "high_school",
          schoolHeldCountryIds: [],
          committees,
          delegates,
        }}
      />
    </main>
  );
}
