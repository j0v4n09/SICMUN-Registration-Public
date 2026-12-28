"use client";

import { useState, useTransition } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import {
  getCheckInStats,
  searchCheckInDelegates,
  setCheckedIn,
  type CheckInDelegate,
} from "@/actions/check-in";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { conferenceLabel, type Conference } from "@/lib/conferences";

export function CheckInConsole({
  initialStats,
}: {
  initialStats: { totalActive: number; checkedIn: number; remaining: number };
}) {
  const [query, setQuery] = useState("");
  const [conference, setConference] = useState<Conference | "all">("all");
  const [results, setResults] = useState<CheckInDelegate[]>([]);
  const [stats, setStats] = useState(initialStats);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function refresh(nextQuery = query, nextConference = conference) {
    startTransition(async () => {
      const [searchResult, statsResult] = await Promise.all([
        searchCheckInDelegates({
          query: nextQuery,
          conference: nextConference === "all" ? undefined : nextConference,
        }),
        getCheckInStats(
          nextConference === "all" ? undefined : nextConference,
        ),
      ]);

      if (searchResult.success) setResults(searchResult.data);
      else setMessage(searchResult.error);

      if (statsResult.success) setStats(statsResult.data);
    });
  }

  function toggleCheckIn(delegate: CheckInDelegate) {
    startTransition(async () => {
      const result = await setCheckedIn(delegate.id, !delegate.checkedInAt);
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage(
        `${delegate.firstName} ${delegate.lastName} ${
          delegate.checkedInAt ? "check-in undone" : "checked in"
        }.`,
      );
      refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Check-in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search paid delegates, mark attendance, undo if needed. QR scan can plug
          into the same search endpoint later.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Active", stats.totalActive],
          ["Checked in", stats.checkedIn],
          ["Remaining", stats.remaining],
        ].map(([label, value]) => (
          <div key={String(label)} className="panel p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search name, email, or school"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") refresh();
            }}
          />
        </div>
        <Select
          value={conference}
          onValueChange={(value) => {
            const next = value as Conference | "all";
            setConference(next);
            refresh(query, next);
          }}
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All conferences</SelectItem>
            <SelectItem value="junior">SICMUN Jr.</SelectItem>
            <SelectItem value="high_school">SICMUN HS</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={() => refresh()} disabled={isPending}>
          Search
        </Button>
      </div>

      {message ? (
        <div className="rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <div className="space-y-3">
        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 px-4 py-10 text-center text-sm text-muted-foreground">
            Search to load delegates. Future QR codes can encode the same delegate id.
          </div>
        ) : (
          results.map((delegate) => (
            <div
              key={delegate.id}
              className="flex flex-col gap-3 rounded-[1.75rem] border border-border/60 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">
                    {delegate.firstName} {delegate.lastName}
                  </p>
                  <Badge variant="muted">
                    {conferenceLabel(delegate.conference)}
                  </Badge>
                  {delegate.checkedInAt ? (
                    <Badge variant="success">Checked in</Badge>
                  ) : (
                    <Badge variant="warning">Not checked in</Badge>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {delegate.email} · {delegate.schoolName ?? "Independent"} ·{" "}
                  {delegate.committeeName ?? "No committee yet"}
                  {delegate.countryName ? ` · ${delegate.countryName}` : ""}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  {[
                    ["Phone", delegate.phone],
                    [
                      "Emergency",
                      [
                        delegate.emergencyContactName,
                        delegate.emergencyContactPhone,
                      ]
                        .filter(Boolean)
                        .join(" · "),
                    ],
                    [
                      "Guardian",
                      [delegate.guardianName, delegate.guardianPhone]
                        .filter(Boolean)
                        .join(" · "),
                    ],
                    ["Dietary", delegate.dietaryRestrictions],
                    ["Accessibility", delegate.accessibilityNeeds],
                  ]
                    .filter(([, value]) => Boolean(value))
                    .map(([label, value]) => (
                      <div key={label} className="flex gap-2">
                        <dt className="text-muted-foreground">{label}:</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                </dl>
              </div>
              <Button
                variant={delegate.checkedInAt ? "outline" : "default"}
                disabled={isPending}
                onClick={() => toggleCheckIn(delegate)}
              >
                {delegate.checkedInAt ? "Undo check-in" : "Mark checked in"}
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
