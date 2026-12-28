"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveSchoolSlotMappings,
  type SchoolAssignmentSlotView,
} from "@/actions/school-assignments";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type RosterDelegate = {
  id: string;
  firstName: string;
  lastName: string;
};

export function SponsorSchoolSlotsPanel({
  schoolId,
  slots,
  delegates,
}: {
  schoolId: string;
  slots: SchoolAssignmentSlotView[];
  delegates: RosterDelegate[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const slot of slots) {
      initial[slot.id] = slot.assignedDelegateId ?? "";
    }
    return initial;
  });

  const usedDelegateIds = useMemo(() => {
    return new Set(
      Object.values(mappings).filter((value) => Boolean(value)),
    );
  }, [mappings]);

  function setDelegate(slotId: string, delegateId: string) {
    setMappings((prev) => ({ ...prev, [slotId]: delegateId }));
  }

  function persist(submit: boolean) {
    startTransition(async () => {
      const result = await saveSchoolSlotMappings({
        schoolId,
        submit,
        mappings: slots.map((slot) => ({
          slotId: slot.id,
          delegateId: mappings[slot.id] ? mappings[slot.id]! : null,
        })),
      });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage(
        submit
          ? "Assignments submitted to SICMUN."
          : "Draft mapping saved.",
      );
      router.refresh();
    });
  }

  if (slots.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4 rounded-[1.75rem] border border-border/60 bg-card/70 p-6">
      <div>
        <h2 className="font-heading text-xl text-foreground">
          Committee & country seats
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          SICMUN assigned these seats to your school. Map each one to a
          delegate on your roster, then submit so individual assignments are
          recorded.
        </p>
      </div>

      {message ? (
        <p className="rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}

      <div className="space-y-3">
        {slots.map((slot) => {
          const selected = mappings[slot.id] ?? "";
          return (
            <div
              key={slot.id}
              className="grid gap-2 rounded-xl border border-border/50 p-4 sm:grid-cols-[1.2fr_1fr] sm:items-end"
            >
              <div>
                <p className="text-sm font-medium">
                  {slot.committeeName} · {slot.countryName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {slot.submittedAt
                    ? `Last submitted ${new Date(slot.submittedAt).toLocaleString()}`
                    : "Not submitted yet"}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`slot-${slot.id}`}>Delegate</Label>
                <select
                  id={`slot-${slot.id}`}
                  value={selected}
                  onChange={(event) =>
                    setDelegate(slot.id, event.target.value)
                  }
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                >
                  <option value="">Unassigned</option>
                  {delegates.map((delegate) => {
                    const taken =
                      usedDelegateIds.has(delegate.id) &&
                      selected !== delegate.id;
                    return (
                      <option
                        key={delegate.id}
                        value={delegate.id}
                        disabled={taken}
                      >
                        {delegate.firstName} {delegate.lastName}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => persist(false)}
        >
          Save draft
        </Button>
        <Button
          type="button"
          disabled={pending}
          onClick={() => persist(true)}
        >
          Submit assignments
        </Button>
      </div>
    </section>
  );
}
