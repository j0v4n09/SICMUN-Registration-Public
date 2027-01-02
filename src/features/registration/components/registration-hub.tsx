"use client";

import { useRouter } from "next/navigation";
import { useCallback, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Buildings, User } from "@phosphor-icons/react";
import {
  GlowingEffect,
} from "@/components/ui/glowing-effect";
import { SpecularButton } from "@/components/ui/specular-button";
import { PricingWindowsPanel } from "@/components/pricing/pricing-windows-panel";
import { useLanguage } from "@/components/providers/language-provider";
import {
  CONFERENCES,
  registrationConferenceValues,
  type Conference,
} from "@/lib/conferences";
import {
  FEES,
  independentTotalCents,
  priceLabel,
  schoolDelegationTotalCents,
} from "@/lib/registration-pricing";
import { cn } from "@/lib/utils";
import type { RegistrationPath } from "@/lib/registration-path";

type Step = "path" | "conference";

const ease = [0.32, 0.72, 0, 1] as const;

const shellClass = "panel p-6 sm:p-8";

function GlowingCard({
  children,
  className,
  onClick,
  selected,
}: {
  children: ReactNode;
  className?: string;
  onClick: () => void;
  selected?: boolean;
}) {
  return (
    <div className="relative rounded-2xl">
      <GlowingEffect
        disabled={false}
        glow
        borderWidth={2}
        spread={36}
        proximity={72}
        inactiveZone={0.65}
      />
      <button
        type="button"
        onClick={onClick}
        className={cn(
          shellClass,
          "relative z-10 flex h-full w-full flex-col text-left transition-colors hover:border-primary/35 hover:bg-muted/30",
          selected && "border-primary bg-primary/5",
          className,
        )}
      >
        {children}
      </button>
    </div>
  );
}

export function RegistrationHub({
  isLoggedIn,
  initialConference,
  initialPath,
  basePath = "/register",
}: {
  isLoggedIn: boolean;
  initialConference?: Conference;
  initialPath?: RegistrationPath;
  basePath?: "/" | "/register";
}) {
  const router = useRouter();
  const { t } = useLanguage();

  // URL search params are the source of truth, which avoids stale local state /
  // remount races that left the CTA stuck on "independent".
  const path = initialPath ?? null;
  const conference = initialConference ?? null;
  const step: Step = path ? "conference" : "path";

  const buildHubUrl = useCallback(
    (next: {
      path?: RegistrationPath | null;
      conference?: Conference | null;
    }) => {
      const params = new URLSearchParams();
      if (next.path) params.set("path", next.path);
      if (next.conference) params.set("conference", next.conference);
      const qs = params.toString();
      return qs ? `${basePath}?${qs}` : basePath;
    },
    [basePath],
  );

  function choosePath(next: RegistrationPath) {
    router.replace(buildHubUrl({ path: next, conference: null }), {
      scroll: false,
    });
  }

  function chooseConference(key: Conference) {
    if (!path) return;
    router.replace(buildHubUrl({ path, conference: key }), {
      scroll: false,
    });
  }

  function goBackToPath() {
    router.replace(buildHubUrl({ path: null, conference: null }), {
      scroll: false,
    });
  }

  const continueHref =
    path && conference
      ? path === "independent"
        ? `/register/independent?conference=${conference}`
        : `/register/school?conference=${conference}`
      : null;

  return (
    <div
      id="register"
      className="mx-auto max-w-5xl scroll-mt-20 px-4 py-7 sm:px-6 sm:py-8 lg:px-8"
    >
      <AnimatePresence mode="wait">
        {step === "path" ? (
          <motion.div
            key="path"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease }}
            className="space-y-6"
          >
            <div>
              <p className="eyebrow">{t("hub.step1")}</p>
              <h2 className="mt-2 font-heading text-2xl text-foreground sm:text-3xl">
                {t("hub.howTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("hub.howBody")}
              </p>
              <p className="mt-3 text-sm text-primary">{t("hub.earlyNote")}</p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <GlowingCard
                onClick={() => choosePath("independent")}
                selected={path === "independent"}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <User weight="duotone" className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-heading text-xl text-foreground">
                  {t("hub.independent")}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("hub.independentBody")}
                </p>
                <p className="mt-3 font-mono text-sm text-foreground">
                  {priceLabel(FEES.independentDelegateCents)}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">
                  {t("hub.continue")}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </span>
              </GlowingCard>

              <GlowingCard
                onClick={() => choosePath("school")}
                selected={path === "school"}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Buildings weight="duotone" className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-heading text-xl text-foreground">
                  {t("hub.school")}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("hub.schoolBody")}
                </p>
                <p className="mt-3 text-sm text-foreground">
                  <span className="font-mono">
                    {priceLabel(FEES.schoolDelegateCents)}
                  </span>{" "}
                  {t("hub.perDelegate")}
                  <span className="text-muted-foreground">
                    {" "}
                    +{" "}
                    <span className="font-mono text-foreground">
                      {priceLabel(FEES.facultyCents)}
                    </span>{" "}
                    {t("hub.perSponsor")}
                  </span>
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">
                  {t("hub.continue")}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </span>
              </GlowingCard>
            </div>
          </motion.div>
        ) : null}

        {step === "conference" && path ? (
          <motion.div
            key={`conference-${path}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease }}
            className="space-y-6"
          >
            <button
              type="button"
              onClick={goBackToPath}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft weight="bold" className="h-4 w-4" />
              {t("hub.back")}
            </button>

            <div>
              <p className="eyebrow">
                {path === "independent"
                  ? t("hub.step2Independent")
                  : t("hub.step2School")}
              </p>
              <h2 className="mt-2 font-heading text-2xl text-foreground sm:text-3xl">
                {t("hub.whichTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("hub.whichBody")}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {registrationConferenceValues.map((key) => {
                const conf = CONFERENCES[key];
                const selected = conference === key;
                const descKey =
                  key === "junior"
                    ? "conf.junior.desc"
                    : key === "college"
                      ? "conf.college.desc"
                      : "conf.hs.desc";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => chooseConference(key)}
                    aria-pressed={selected}
                    className={cn(
                      "panel p-6 text-left transition-colors",
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                        : "hover:border-primary/35 hover:bg-muted/30",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-heading text-xl text-foreground">
                        {conf.label}
                      </p>
                      {selected ? (
                        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t(descKey)}
                    </p>
                    <p className="mt-4 text-sm text-primary">
                      {t("hub.grades", { grades: conf.grades.join("–") })}
                    </p>
                    {path === "independent" ? (
                      <p className="mt-3 font-mono text-sm text-foreground">
                        {priceLabel(FEES.independentDelegateCents)}
                        <span className="mt-1 block text-xs font-sans text-muted-foreground">
                          {t("hub.feeIndependentNote")}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-3 text-sm text-foreground">
                        <span className="font-mono">
                          {priceLabel(FEES.schoolDelegateCents)}
                        </span>{" "}
                        {t("hub.perDelegate")}
                        <span className="mt-1 block text-xs text-muted-foreground">
                          +{" "}
                          <span className="font-mono text-foreground">
                            {priceLabel(FEES.facultyCents)}
                          </span>{" "}
                          {t("hub.perSponsor")}
                          {" + "}
                          <span className="font-mono text-foreground">
                            {priceLabel(FEES.schoolFeeCents)}
                          </span>{" "}
                          school fee
                        </span>
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {conference && continueHref ? (
              <div className={cn(shellClass, "space-y-4")}>
                <p className="text-sm text-muted-foreground">
                  {path === "independent" ? (
                    <>
                      {t("hub.exampleIndependent")}{" "}
                      <span className="font-mono font-medium text-foreground">
                        {priceLabel(independentTotalCents(1))}
                      </span>
                    </>
                  ) : (
                    <>
                      {t("hub.exampleSchool")}{" "}
                      <span className="font-mono font-medium text-foreground">
                        {priceLabel(
                          schoolDelegationTotalCents(10, 1),
                        )}
                      </span>
                    </>
                  )}
                </p>
                <SpecularButton
                  key={`cta-${path}-${conference}`}
                  size="lg"
                  className="inline-flex items-center gap-2"
                  onClick={() => {
                    const href = isLoggedIn
                      ? continueHref
                      : `/login?redirect=${encodeURIComponent(continueHref)}`;
                    router.push(href);
                  }}
                >
                  {path === "independent"
                    ? t("hub.ctaIndependent")
                    : t("hub.ctaSchool")}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </SpecularButton>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <section
        id="pricing"
        className="mt-12 scroll-mt-20 space-y-4 border-t border-border pt-10"
      >
        <div>
          <p className="eyebrow">{t("hub.pricingEyebrow")}</p>
          <h2 className="mt-2 font-heading text-xl text-foreground sm:text-2xl">
            {t("hub.pricingTitle")}
          </h2>
        </div>

        <PricingWindowsPanel />
      </section>
    </div>
  );
}
