import type { AssignmentBoard } from "@/lib/assignments/types";

/**
 * Assignment priorities:
 * 1. Highest ranked preference still available
 * 2. Committee capacity
 * 3. Balanced school representation
 * 4. Balanced experience levels
 * Manual overrides are preserved.
 */
export function runAssignmentAlgorithm(
  board: AssignmentBoard,
): Array<{ delegateId: string; committeeId: string }> {
  const openSeats = new Map(
    board.committees.map((c) => [c.id, c.capacity] as const),
  );
  const schoolCounts = new Map<string, Map<string, number>>();
  const experienceCounts = new Map<
    string,
    Map<"beginner" | "intermediate" | "advanced" | "unknown", number>
  >();

  const result: Array<{ delegateId: string; committeeId: string }> = [];

  function bump(committeeId: string, schoolKey: string, expKey: string) {
    openSeats.set(committeeId, (openSeats.get(committeeId) ?? 0) - 1);
    const schools = schoolCounts.get(committeeId) ?? new Map();
    schools.set(schoolKey, (schools.get(schoolKey) ?? 0) + 1);
    schoolCounts.set(committeeId, schools);
    const exps = experienceCounts.get(committeeId) ?? new Map();
    const key = expKey as "beginner" | "intermediate" | "advanced" | "unknown";
    exps.set(key, (exps.get(key) ?? 0) + 1);
    experienceCounts.set(committeeId, exps);
  }

  for (const delegate of board.delegates) {
    if (delegate.isManualOverride && delegate.assignedCommitteeId) {
      result.push({
        delegateId: delegate.id,
        committeeId: delegate.assignedCommitteeId,
      });
      bump(
        delegate.assignedCommitteeId,
        delegate.schoolId ?? delegate.schoolName ?? "independent",
        delegate.experienceLevel ?? "unknown",
      );
    }
  }

  const locked = new Set(result.map((row) => row.delegateId));

  const sortable = board.delegates
    .filter((d) => !locked.has(d.id))
    .slice()
    .sort((a, b) => {
      const aTop = a.preferences[0]?.rank ?? 99;
      const bTop = b.preferences[0]?.rank ?? 99;
      if (aTop !== bTop) return aTop - bTop;
      return `${a.lastName}${a.firstName}`.localeCompare(
        `${b.lastName}${b.firstName}`,
      );
    });

  for (const delegate of sortable) {
    const schoolKey = delegate.schoolId ?? delegate.schoolName ?? "independent";
    const expKey = delegate.experienceLevel ?? "unknown";

    const candidates = [
      ...delegate.preferences.map((p) => p.committeeId),
      ...board.committees.map((c) => c.id),
    ];

    const uniqueCandidates = [...new Set(candidates)];

    let best: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const committeeId of uniqueCandidates) {
      const seats = openSeats.get(committeeId) ?? 0;
      if (seats <= 0) continue;

      const pref = delegate.preferences.find(
        (p) => p.committeeId === committeeId,
      );
      const preferenceScore = pref ? pref.rank * 100 : 900;

      const schoolMap = schoolCounts.get(committeeId) ?? new Map();
      const schoolScore = (schoolMap.get(schoolKey) ?? 0) * 12;

      const expMap = experienceCounts.get(committeeId) ?? new Map();
      const expScore =
        (expMap.get(
          expKey as "beginner" | "intermediate" | "advanced" | "unknown",
        ) ?? 0) * 4;

      const capacity =
        board.committees.find((c) => c.id === committeeId)?.capacity ?? 1;
      const fillRatio = 1 - seats / capacity;
      const balanceScore = fillRatio * 8;

      const score = preferenceScore + schoolScore + expScore + balanceScore;
      if (score < bestScore) {
        bestScore = score;
        best = committeeId;
      }
    }

    if (best) {
      result.push({ delegateId: delegate.id, committeeId: best });
      bump(best, schoolKey, expKey);
    }
  }

  return result;
}
