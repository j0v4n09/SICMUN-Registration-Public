"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  createCommittee,
  deleteCommittee,
  setCommitteeOpen,
  updateCommittee,
  type CommitteeInput,
} from "@/actions/admin";
import { setCommitteeCountries } from "@/actions/assignments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  COMMITTEE_AUDIENCES,
  committeeAudienceValues,
  type CommitteeAudience,
} from "@/lib/conferences";
import {
  COMMITTEE_DIFFICULTIES,
  COMMITTEE_LANGUAGES,
  committeeDifficultyLabel,
  committeeLanguageLabel,
  type CommitteeDifficulty,
  type CommitteeLanguage,
} from "@/lib/committees";

const formSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  topic: z.string().optional(),
  conference: z.enum(committeeAudienceValues),
  difficulty: z.enum(COMMITTEE_DIFFICULTIES),
  language: z.enum(COMMITTEE_LANGUAGES),
  capacity: z.coerce.number().int().min(1).max(500),
  chairName: z.string().optional(),
  isOpen: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

type CommitteeRow = {
  id: string;
  name: string;
  description: string | null;
  topic: string | null;
  conference: CommitteeAudience;
  difficulty: string;
  language: string;
  capacity: number;
  chairName: string | null;
  isOpen: boolean;
  sortOrder: number;
  assignedCount: number;
  countries: string[];
};

const SAMPLE_COUNTRIES = [
  "United States",
  "United Kingdom",
  "France",
  "China",
  "Russian Federation",
  "Brazil",
  "India",
  "Kenya",
  "Japan",
  "Germany",
];

function CountryEditor({ committee }: { committee: CommitteeRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(committee.countries.join("\n"));
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(nextDraft: string) {
    setStatus(null);
    startTransition(async () => {
      const result = await setCommitteeCountries(
        committee.id,
        nextDraft.split("\n"),
      );
      setStatus(
        result.success
          ? `Saved ${result.data.count} countries.`
          : result.error,
      );
      router.refresh();
    });
  }

  if (!open) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
        <span className="text-xs text-muted-foreground">
          {committee.countries.length > 0
            ? `${committee.countries.length} countries: ${committee.countries.slice(0, 4).join(", ")}${
                committee.countries.length > 4 ? "…" : ""
              }`
            : "No countries yet"}
        </span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            setDraft(committee.countries.join("\n"));
            setOpen(true);
          }}
        >
          Edit countries
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2 border-t border-border/50 pt-3">
      <Label className="text-xs">One country per line</Label>
      <Textarea
        rows={8}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={"United States\nFrance\nKenya"}
        className="font-mono text-xs"
      />
      <p className="text-xs text-muted-foreground">
        Removing a country that is already assigned clears that
        delegate&apos;s country.
      </p>
      {status ? (
        <p className="text-xs text-muted-foreground">{status}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={isPending} onClick={() => save(draft)}>
          Save countries
        </Button>
        {committee.countries.length === 0 ? (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => {
              const seeded = SAMPLE_COUNTRIES.join("\n");
              setDraft(seeded);
              save(seeded);
            }}
          >
            Add 10 test countries
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Done
        </Button>
      </div>
    </div>
  );
}

export function CommitteeManager({
  committees,
}: {
  committees: CommitteeRow[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<CommitteeInput>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      topic: "",
      conference: "high_school",
      difficulty: "intermediate",
      language: "en",
      capacity: 30,
      chairName: "",
      isOpen: true,
      sortOrder: 0,
    },
  });

  function loadCommittee(committee: CommitteeRow) {
    setEditingId(committee.id);
    form.reset({
      name: committee.name,
      description: committee.description ?? "",
      topic: committee.topic ?? "",
      conference: committee.conference,
      difficulty: (COMMITTEE_DIFFICULTIES as readonly string[]).includes(
        committee.difficulty,
      )
        ? (committee.difficulty as CommitteeDifficulty)
        : "intermediate",
      language: (COMMITTEE_LANGUAGES as readonly string[]).includes(
        committee.language,
      )
        ? (committee.language as CommitteeLanguage)
        : "en",
      capacity: committee.capacity,
      chairName: committee.chairName ?? "",
      isOpen: committee.isOpen,
      sortOrder: committee.sortOrder,
    });
  }

  function resetForm() {
    setEditingId(null);
    form.reset({
      name: "",
      description: "",
      topic: "",
      conference: "high_school",
      difficulty: "intermediate",
      language: "en",
      capacity: 30,
      chairName: "",
      isOpen: true,
      sortOrder: 0,
    });
  }

  function onSubmit(values: CommitteeInput) {
    setMessage(null);
    startTransition(async () => {
      const result = editingId
        ? await updateCommittee(editingId, values)
        : await createCommittee(values);
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage(editingId ? "Committee updated." : "Committee created.");
      resetForm();
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="panel overflow-hidden"
      >
        <div className="panel space-y-4 p-6">
          <h2 className="text-lg font-semibold tracking-tight">
            {editingId ? "Edit committee" : "Create committee"}
          </h2>

          <div className="space-y-2">
            <Label>Name</Label>
            <Input {...form.register("name")} />
          </div>
          <div className="space-y-2">
            <Label>Conference</Label>
            <Controller
              control={form.control}
              name="conference"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {committeeAudienceValues.map((key) => (
                      <SelectItem key={key} value={key}>
                        {COMMITTEE_AUDIENCES[key].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label>Level</Label>
            <Controller
              control={form.control}
              name="difficulty"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMITTEE_DIFFICULTIES.map((level) => (
                      <SelectItem key={level} value={level}>
                        {committeeDifficultyLabel(level)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label>Language</Label>
            <Controller
              control={form.control}
              name="language"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMITTEE_LANGUAGES.map((language) => (
                      <SelectItem key={language} value={language}>
                        {committeeLanguageLabel(language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label>Topic</Label>
            <Input {...form.register("topic")} />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea {...form.register("description")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Capacity</Label>
              <Input type="number" {...form.register("capacity")} />
            </div>
            <div className="space-y-2">
              <Label>Sort order</Label>
              <Input type="number" {...form.register("sortOrder")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Chair</Label>
            <Input {...form.register("chairName")} />
          </div>
          <Controller
            control={form.control}
            name="isOpen"
            render={({ field }) => (
              <label className="flex items-center gap-3 rounded-2xl border border-border/60 px-3 py-2.5 text-sm">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                Open for preferences
              </label>
            )}
          />

          {message ? (
            <p className="text-sm text-muted-foreground">{message}</p>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" disabled={isPending}>
              {editingId ? "Save changes" : "Create"}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      <div className="space-y-3">
        {committees.map((committee) => (
          <div
            key={committee.id}
            className="rounded-[1.75rem] border border-border/60 bg-card px-5 py-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{committee.name}</h3>
                  <Badge variant="muted">
                    {COMMITTEE_AUDIENCES[committee.conference]?.shortLabel ??
                      committee.conference}
                  </Badge>
                  <Badge variant="outline">
                    {committeeDifficultyLabel(committee.difficulty)}
                  </Badge>
                  <Badge variant="outline">
                    {committeeLanguageLabel(committee.language)}
                  </Badge>
                  <Badge variant={committee.isOpen ? "success" : "warning"}>
                    {committee.isOpen ? "Open" : "Closed"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {committee.topic || "No topic"} ·{" "}
                  <span className="font-mono">
                    {committee.assignedCount}/{committee.capacity}
                  </span>{" "}
                  seated
                </p>
                {committee.chairName ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Chair: {committee.chairName}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => loadCommittee(committee)}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await setCommitteeOpen(committee.id, !committee.isOpen);
                      router.refresh();
                    })
                  }
                >
                  {committee.isOpen ? "Close" : "Open"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await deleteCommittee(committee.id);
                      setMessage(
                        result.success ? "Committee deleted." : result.error,
                      );
                      router.refresh();
                    })
                  }
                >
                  Delete
                </Button>
              </div>
            </div>
            <CountryEditor committee={committee} />
          </div>
        ))}
      </div>
    </div>
  );
}
