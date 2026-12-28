"use client";

import { useMemo, useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import {
  autoAssignConference,
  saveAssignments,
  type AssignmentBoard,
  type AssignmentBoardCountry,
} from "@/actions/assignments";
import { runAssignmentAlgorithm } from "@/lib/assignments/algorithm";
import { downloadCsv } from "@/features/admin/components/admin-data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { conferenceLabel, type Conference } from "@/lib/conferences";
import { cn } from "@/lib/utils";

const UNASSIGNED = "unassigned";

function DelegateCard({
  id,
  name,
  school,
  experience,
  manual,
  dragging,
  countries,
  countryId,
  takenCountryIds,
  onCountryChange,
}: {
  id: string;
  name: string;
  school: string;
  experience: string;
  manual?: boolean;
  dragging?: boolean;
  countries?: AssignmentBoardCountry[];
  countryId?: string | null;
  takenCountryIds?: Set<string>;
  onCountryChange?: (countryId: string | null) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "rounded-2xl border border-border/60 bg-card px-3 py-2.5",
        dragging && "opacity-40",
        manual && "ring-1 ring-primary/30",
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing active:scale-[0.99]"
      >
        <p className="text-sm font-medium">{name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {school} · {experience}
        </p>
      </div>

      {countries ? (
        <select
          value={countryId ?? ""}
          // The pointer sensor lives on the parent, so keep the select usable.
          onPointerDown={(event) => event.stopPropagation()}
          onChange={(event) => onCountryChange?.(event.target.value || null)}
          className={cn(
            "mt-2 w-full rounded-lg border border-border/60 bg-background px-2 py-1.5 text-xs",
            !countryId && "text-muted-foreground",
          )}
        >
          <option value="">No country assigned</option>
          {countries.map((country) => {
            const taken =
              takenCountryIds?.has(country.id) && country.id !== countryId;
            return (
              <option key={country.id} value={country.id} disabled={taken}>
                {country.name}
                {taken ? " (taken)" : ""}
              </option>
            );
          })}
        </select>
      ) : null}
    </div>
  );
}

function DropColumn({
  id,
  title,
  meta,
  children,
  itemIds,
}: {
  id: string;
  title: string;
  meta: string;
  children: React.ReactNode;
  itemIds: string[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-[1.75rem] border border-border/60 bg-muted/20 p-3 transition-colors",
        isOver && "border-primary/40 bg-primary/5",
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-2 px-1">
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="font-mono text-xs text-muted-foreground">{meta}</p>
        </div>
      </div>
      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <div className="min-h-[120px] space-y-2">{children}</div>
      </SortableContext>
    </div>
  );
}

export function AssignmentBoard({
  initialBoard,
}: {
  initialBoard: AssignmentBoard;
}) {
  const router = useRouter();
  const [board, setBoard] = useState(initialBoard);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const columns = useMemo(() => {
    const map = new Map<string, string[]>();
    map.set(UNASSIGNED, []);
    for (const committee of board.committees) {
      map.set(committee.id, []);
    }
    for (const delegate of board.delegates) {
      const key = delegate.assignedCommitteeId ?? UNASSIGNED;
      const list = map.get(key) ?? map.get(UNASSIGNED)!;
      list.push(delegate.id);
    }
    return map;
  }, [board]);

  const delegateMap = useMemo(
    () => new Map(board.delegates.map((d) => [d.id, d])),
    [board.delegates],
  );

  const takenCountryIds = useMemo(() => {
    const taken = new Set(board.schoolHeldCountryIds ?? []);
    for (const delegate of board.delegates) {
      if (delegate.assignedCountryId) taken.add(delegate.assignedCountryId);
    }
    return taken;
  }, [board.delegates, board.schoolHeldCountryIds]);

  function moveDelegate(delegateId: string, committeeId: string | null) {
    setBoard((current) => ({
      ...current,
      delegates: current.delegates.map((delegate) =>
        delegate.id === delegateId
          ? {
              ...delegate,
              assignedCommitteeId: committeeId,
              // Countries belong to a committee, so a move releases the seat.
              assignedCountryId:
                delegate.assignedCommitteeId === committeeId
                  ? delegate.assignedCountryId
                  : null,
              isManualOverride: true,
            }
          : delegate,
      ),
    }));
  }

  function setDelegateCountry(delegateId: string, countryId: string | null) {
    setBoard((current) => ({
      ...current,
      delegates: current.delegates.map((delegate) =>
        delegate.id === delegateId
          ? { ...delegate, assignedCountryId: countryId }
          : delegate,
      ),
    }));
  }

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const delegateId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId) return;

    if (overId === UNASSIGNED || board.committees.some((c) => c.id === overId)) {
      moveDelegate(delegateId, overId === UNASSIGNED ? null : overId);
      return;
    }

    const overDelegate = delegateMap.get(overId);
    if (overDelegate) {
      moveDelegate(delegateId, overDelegate.assignedCommitteeId);
    }
  }

  function runAuto() {
    const computed = runAssignmentAlgorithm(board);
    const computedMap = new Map(
      computed.map((row) => [row.delegateId, row.committeeId]),
    );
    setBoard((current) => ({
      ...current,
      delegates: current.delegates.map((delegate) => {
        if (delegate.isManualOverride) return delegate;
        const committeeId = computedMap.get(delegate.id) ?? null;
        return {
          ...delegate,
          assignedCommitteeId: committeeId,
          assignedCountryId:
            delegate.assignedCommitteeId === committeeId
              ? delegate.assignedCountryId
              : null,
          isManualOverride: false,
        };
      }),
    }));
    setMessage("Preview generated. Save to persist.");
  }

  function save(notify: boolean) {
    setMessage(null);
    startTransition(async () => {
      const result = await saveAssignments({
        conference: board.conference,
        notify,
        assignments: board.delegates.map((delegate) => ({
          delegateId: delegate.id,
          committeeId: delegate.assignedCommitteeId,
          countryId: delegate.assignedCountryId,
          isManualOverride: delegate.isManualOverride,
        })),
      });
      setMessage(
        result.success
          ? `Saved ${result.data.saved} assignments${notify ? " and emailed delegates" : ""}.`
          : result.error,
      );
      router.refresh();
    });
  }

  function exportAssignments() {
    const committeeName = new Map(
      board.committees.map((c) => [c.id, c.name] as const),
    );
    const countryName = new Map(
      board.committees.flatMap((c) =>
        c.countries.map((country) => [country.id, country.name] as const),
      ),
    );
    downloadCsv(`${board.conference}-assignments.csv`, [
      ["delegate", "email", "school", "committee", "country", "manual_override"],
      ...board.delegates.map((d) => [
        `${d.firstName} ${d.lastName}`,
        d.email,
        d.schoolName ?? "",
        d.assignedCommitteeId
          ? (committeeName.get(d.assignedCommitteeId) ?? "")
          : "Unassigned",
        d.assignedCountryId ? (countryName.get(d.assignedCountryId) ?? "") : "",
        d.isManualOverride ? "yes" : "no",
      ]),
    ]);
  }

  const activeDelegate = activeId ? delegateMap.get(activeId) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Committee assignments
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {conferenceLabel(board.conference)} · drag delegates between rooms,
            then pick each delegate&apos;s country. Manual moves stay locked
            during auto-assign.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={runAuto} disabled={isPending}>
            Auto-assign
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              startTransition(async () => {
                const result = await autoAssignConference(board.conference, false);
                setMessage(
                  result.success
                    ? `Auto-assigned and saved ${result.data.saved}.`
                    : result.error,
                );
                router.refresh();
              })
            }
            disabled={isPending}
          >
            Auto + save
          </Button>
          <Button variant="outline" onClick={exportAssignments}>
            Export
          </Button>
          <Button onClick={() => save(false)} disabled={isPending}>
            Save
          </Button>
          <Button variant="secondary" onClick={() => save(true)} disabled={isPending}>
            Save + notify
          </Button>
        </div>
      </div>

      {message ? (
        <div className="rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          <DropColumn
            id={UNASSIGNED}
            title="Unassigned"
            meta={`${columns.get(UNASSIGNED)?.length ?? 0} delegates`}
            itemIds={columns.get(UNASSIGNED) ?? []}
          >
            {(columns.get(UNASSIGNED) ?? []).map((id) => {
              const delegate = delegateMap.get(id)!;
              return (
                <DelegateCard
                  key={id}
                  id={id}
                  name={`${delegate.firstName} ${delegate.lastName}`}
                  school={delegate.schoolName ?? "Independent"}
                  experience={delegate.experienceLevel ?? "unspecified"}
                  manual={delegate.isManualOverride}
                  dragging={activeId === id}
                />
              );
            })}
          </DropColumn>

          {board.committees.map((committee) => {
            const ids = columns.get(committee.id) ?? [];
            const claimed = ids.filter((id) =>
              Boolean(delegateMap.get(id)?.assignedCountryId),
            ).length;
            return (
              <DropColumn
                key={committee.id}
                id={committee.id}
                title={committee.name}
                meta={`${ids.length}/${committee.capacity} seats${
                  ids.length > committee.capacity ? " · OVER" : ""
                } · ${claimed}/${committee.countries.length} countries`}
                itemIds={ids}
              >
                {ids.length > committee.capacity ? (
                  <Badge variant="destructive">Over capacity</Badge>
                ) : null}
                {committee.countries.length === 0 ? (
                  <p className="px-1 pb-1 text-xs text-muted-foreground">
                    No countries yet — add them under Committees.
                  </p>
                ) : null}
                {ids.map((id) => {
                  const delegate = delegateMap.get(id)!;
                  return (
                    <DelegateCard
                      key={id}
                      id={id}
                      name={`${delegate.firstName} ${delegate.lastName}`}
                      school={delegate.schoolName ?? "Independent"}
                      experience={delegate.experienceLevel ?? "unspecified"}
                      manual={delegate.isManualOverride}
                      dragging={activeId === id}
                      countries={committee.countries}
                      countryId={delegate.assignedCountryId}
                      takenCountryIds={takenCountryIds}
                      onCountryChange={(countryId) =>
                        setDelegateCountry(id, countryId)
                      }
                    />
                  );
                })}
              </DropColumn>
            );
          })}
        </div>

        <DragOverlay>
          {activeDelegate ? (
            <div className="rounded-2xl border border-primary/30 bg-card px-3 py-2.5 shadow-lg">
              <p className="text-sm font-medium">
                {activeDelegate.firstName} {activeDelegate.lastName}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

export function AssignmentConferenceSwitcher({
  conference,
}: {
  conference: Conference;
}) {
  return (
    <div className="mb-6 flex gap-2">
      <Button
        size="sm"
        variant={conference === "junior" ? "default" : "outline"}
        asChild
      >
        <a href="/dashboard/admin/assignments?conference=junior">SICMUN Jr.</a>
      </Button>
      <Button
        size="sm"
        variant={conference === "high_school" ? "default" : "outline"}
        asChild
      >
        <a href="/dashboard/admin/assignments?conference=high_school">
          SICMUN HS
        </a>
      </Button>
    </div>
  );
}
