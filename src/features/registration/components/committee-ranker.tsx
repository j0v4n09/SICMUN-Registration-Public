"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Plus, X } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";
import type { CommitteeOption } from "@/actions/registration";
import { committeeAudienceLabel } from "@/lib/conferences";
import {
  COMMITTEE_DIFFICULTIES,
  committeeAudienceNote,
  committeeDifficultyLabel,
  committeeLanguageLabel,
} from "@/lib/committees";

interface CommitteeRankerProps {
  committees: CommitteeOption[];
  value: Array<{ committeeId: string; rank: number }>;
  onChange: (value: Array<{ committeeId: string; rank: number }>) => void;
  maxRanks?: number;
  error?: string;
}

function CommitteeMeta({
  committee,
}: {
  committee: Pick<
    CommitteeOption,
    | "name"
    | "difficulty"
    | "topic"
    | "description"
    | "capacity"
    | "conference"
    | "language"
  > & { capacity?: number };
}) {
  const audience = committeeAudienceNote(committee);
  const detail =
    committee.topic ||
    committee.description ||
    (committee.capacity != null ? `${committee.capacity} seats` : null);

  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium">{committee.name}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        <Badge variant="muted" className="text-[10px]">
          {committeeAudienceLabel(committee.conference)}
        </Badge>
        <Badge variant="outline" className="text-[10px]">
          {committeeLanguageLabel(committee.language)}
        </Badge>
        <Badge variant="outline" className="text-[10px]">
          {committeeDifficultyLabel(committee.difficulty)}
        </Badge>
      </div>
      {audience ? (
        <p className="mt-0.5 truncate text-xs font-medium text-primary">
          {audience}
        </p>
      ) : null}
      {detail ? (
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {detail}
        </p>
      ) : null}
    </div>
  );
}

export function CommitteeRanker({
  committees,
  value,
  onChange,
  maxRanks = 5,
  error,
}: CommitteeRankerProps) {
  const { t } = useLanguage();
  const rankedIds = new Set(value.map((item) => item.committeeId));
  const rankedCommittees = value
    .slice()
    .sort((a, b) => a.rank - b.rank)
    .map((item) => {
      const committee = committees.find((c) => c.id === item.committeeId);
      return committee
        ? { ...item, committee }
        : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const available = committees.filter((c) => !rankedIds.has(c.id));
  const availableByLevel = COMMITTEE_DIFFICULTIES.map((level) => ({
    level,
    label: committeeDifficultyLabel(level),
    items: available.filter((c) => c.difficulty === level),
  })).filter((group) => group.items.length > 0);

  const ungrouped = available.filter(
    (c) =>
      !(COMMITTEE_DIFFICULTIES as readonly string[]).includes(c.difficulty),
  );

  function renumber(
    items: Array<{ committeeId: string; rank: number }>,
  ): Array<{ committeeId: string; rank: number }> {
    return items.map((item, index) => ({
      committeeId: item.committeeId,
      rank: index + 1,
    }));
  }

  function addCommittee(committeeId: string) {
    if (value.length >= maxRanks || rankedIds.has(committeeId)) return;
    onChange(renumber([...value, { committeeId, rank: value.length + 1 }]));
  }

  function removeCommittee(committeeId: string) {
    onChange(renumber(value.filter((item) => item.committeeId !== committeeId)));
  }

  function move(committeeId: string, direction: -1 | 1) {
    const sorted = value.slice().sort((a, b) => a.rank - b.rank);
    const index = sorted.findIndex((item) => item.committeeId === committeeId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    const next = sorted.slice();
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item!);
    onChange(renumber(next));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">
              {t("ranker.yourRanking")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("form.committeePrefs")}
            </p>
          </div>
          <Badge variant="muted">{rankedCommittees.length}/{maxRanks}</Badge>
        </div>

        <LayoutGroup>
          <div className="space-y-2">
            <AnimatePresence initial={false} mode="popLayout">
              {rankedCommittees.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-[1.5rem] border border-dashed border-border/80 bg-muted/30 px-5 py-8 text-center"
                >
                  <p className="text-sm text-muted-foreground">
                    {t("ranker.emptyRanked")}
                  </p>
                </motion.div>
              ) : (
                rankedCommittees.map((item) => (
                  <motion.div
                    key={item.committeeId}
                    layout
                    layoutId={item.committeeId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 100, damping: 20 }}
                    className="rounded-xl bg-muted/50"
                  >
                    <div className="flex items-center gap-3 rounded-xl bg-muted/60 px-4 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-sm font-semibold text-primary">
                        {item.rank}
                      </span>
                      <CommitteeMeta committee={item.committee} />
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => move(item.committeeId, -1)}
                          disabled={item.rank === 1}
                          aria-label="Move up"
                        >
                          <ArrowUp weight="bold" className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => move(item.committeeId, 1)}
                          disabled={item.rank === rankedCommittees.length}
                          aria-label="Move down"
                        >
                          <ArrowDown weight="bold" className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => removeCommittee(item.committeeId)}
                          aria-label="Remove"
                        >
                          <X weight="bold" className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </LayoutGroup>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-foreground">
          {t("ranker.available")}
        </p>
        <div className="grid gap-4">
          {available.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {committees.length === 0
                ? "No open committees yet. You can continue without ranking — preferences and spots are not guaranteed."
                : "All available committees are in your ranking."}
            </p>
          ) : (
            <>
              {availableByLevel.map((group) => (
                <div key={group.level} className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    {group.label}
                  </p>
                  {group.items.map((committee, index) => (
                    <button
                      key={committee.id}
                      type="button"
                      onClick={() => addCommittee(committee.id)}
                      disabled={value.length >= maxRanks}
                      style={{ animationDelay: `${index * 40}ms` }}
                      className={cn(
                        "group flex w-full items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card px-4 py-3 text-left transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-primary/30 hover:shadow-[0_12px_30px_-18px_rgba(37,99,235,0.35)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50",
                      )}
                    >
                      <CommitteeMeta committee={committee} />
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-transform duration-300 group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-105">
                        <Plus weight="bold" className="h-4 w-4" />
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {ungrouped.map((committee) => (
                <button
                  key={committee.id}
                  type="button"
                  onClick={() => addCommittee(committee.id)}
                  disabled={value.length >= maxRanks}
                  className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card px-4 py-3 text-left"
                >
                  <CommitteeMeta committee={committee} />
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Plus weight="bold" className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
