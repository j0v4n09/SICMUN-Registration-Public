"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  allocateSchoolAssignmentSlot,
  removeSchoolAssignmentSlot,
  type AllocatableCountry,
  type SchoolAssignmentSlotView,
} from "@/actions/school-assignments";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function AdminSchoolSlotsPanel({
  schoolId,
  initialSlots,
  allocatable,
}: {
  schoolId: string;
  initialSlots: SchoolAssignmentSlotView[];
  allocatable: AllocatableCountry[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [countryId, setCountryId] = useState("");

  const grouped = useMemo(() => {
    const map = new Map<string, AllocatableCountry[]>();
    for (const row of allocatable) {
      const list = map.get(row.committeeName) ?? [];
      list.push(row);
      map.set(row.committeeName, list);
    }
    return [...map.entries()];
  }, [allocatable]);

  function allocate() {
    if (!countryId) return;
    startTransition(async () => {
      const result = await allocateSchoolAssignmentSlot({ schoolId, countryId });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage("Seat allocated to this school.");
      setCountryId("");
      router.refresh();
    });
  }

  function remove(slotId: string) {
    startTransition(async () => {
      const result = await removeSchoolAssignmentSlot(slotId);
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage("Seat removed from this school.");
      router.refresh();
    });
  }

  return (
    <section className="space-y-4 rounded-[1.5rem] border border-border/60 bg-card/60 p-5">
      <div>
        <h2 className="font-heading text-xl text-foreground">
          School committee seats
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Give this school committee/country packages. The advisor maps students
          onto these seats from their sponsor dashboard. Per-delegate admin
          assignments still work as before.
        </p>
      </div>

      {message ? (
        <p className="rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="allocate-country">Add committee + country</Label>
          <select
            id="allocate-country"
            value={countryId}
            onChange={(event) => setCountryId(event.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">Select an open seat…</option>
            {grouped.map(([committeeName, countries]) => (
              <optgroup key={committeeName} label={committeeName}>
                {countries.map((country) => (
                  <option key={country.countryId} value={country.countryId}>
                    {country.countryName}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <Button
          type="button"
          onClick={allocate}
          disabled={pending || !countryId}
        >
          Allocate to school
        </Button>
      </div>

      {initialSlots.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No seats allocated yet.
        </p>
      ) : (
        <ul className="divide-y divide-border/50 rounded-xl border border-border/50">
          {initialSlots.map((slot) => (
            <li
              key={slot.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {slot.committeeName} · {slot.countryName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {slot.assignedDelegateName
                    ? `Mapped to ${slot.assignedDelegateName}`
                    : "Not mapped by school yet"}
                  {slot.submittedAt ? " · submitted" : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => remove(slot.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
