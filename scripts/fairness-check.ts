/**
 * Fairness check for the committee assignment algorithm, using made-up delegates.
 *
 * Runs 300 simulated conferences and compares how often delegates early and late
 * in the alphabet get their first choice. The two numbers should be close.
 *
 * Run: npx tsx scripts/fairness-check.ts
 */
import { runAssignmentAlgorithm } from "../src/lib/assignments/algorithm";

type Input = Parameters<typeof runAssignmentAlgorithm>[0];

const TRIALS = 300;
const DELEGATES_PER_TRIAL = 80;
const COMMITTEES = [..."ABCDEF"];
const POPULARITY = [0.35, 0.25, 0.15, 0.1, 0.1, 0.05];
const LEVELS = ["beginner", "intermediate", "advanced"];

// Seeded generator, so every run gives the same result.
let seed = 7;
function random() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}

function pickCommittee() {
  let u = random();
  let i = 0;
  while (u > POPULARITY[i] && i < COMMITTEES.length - 1) {
    u -= POPULARITY[i];
    i++;
  }
  return COMMITTEES[i];
}

function makeDelegate(i: number) {
  const choices: string[] = [];
  while (choices.length < 3) {
    const committee = pickCommittee();
    if (!choices.includes(committee)) choices.push(committee);
  }
  const initial = String.fromCharCode(65 + Math.floor((i / DELEGATES_PER_TRIAL) * 26));
  return {
    id: `d${i}`,
    firstName: "F",
    lastName: initial + String(i).padStart(3, "0"),
    email: "",
    schoolId: `s${Math.floor(random() * 8)}`,
    schoolName: null,
    experienceLevel: LEVELS[Math.floor(random() * LEVELS.length)],
    preferences: choices.map((committeeId, k) => ({ committeeId, rank: k + 1 })),
    assignedCommitteeId: null,
    assignedCountryId: null,
    isManualOverride: false,
  };
}

const results = {
  early: { firstChoice: 0, total: 0 },
  late: { firstChoice: 0, total: 0 },
};

for (let trial = 0; trial < TRIALS; trial++) {
  const committees = COMMITTEES.map((c) => ({
    id: c,
    name: c,
    capacity: 15,
    chairName: null,
    countries: [],
  }));
  const delegates = Array.from({ length: DELEGATES_PER_TRIAL }, (_, i) => makeDelegate(i));

  const assignments = runAssignmentAlgorithm({
    conference: "x",
    committees,
    delegates,
    schoolHeldCountryIds: [],
  } as unknown as Input);

  for (const assignment of assignments) {
    const delegate = delegates.find((d) => d.id === assignment.delegateId);
    if (!delegate) continue;
    const group = delegate.lastName < "N" ? results.early : results.late;
    group.total++;
    if (delegate.preferences[0].committeeId === assignment.committeeId) group.firstChoice++;
  }
}

for (const [name, { firstChoice, total }] of Object.entries(results)) {
  console.log(name, `${((firstChoice / total) * 100).toFixed(1)}% got first choice`);
}
