"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { W9DownloadLink } from "@/components/payment/check-payment-instructions";
import { PricingWindowsPanel } from "@/components/pricing/pricing-windows-panel";
import { Button } from "@/components/ui/button";
import { CHECK_PAYEE } from "@/lib/payment-info";
import { FEES, priceLabel } from "@/lib/registration-pricing";

export function PricingSection() {
  return (
    <section id="pricing" className="bg-muted/40 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">Pricing</p>
          <h2 className="mt-3 font-heading text-3xl text-foreground sm:text-[2.5rem]">
            Registration fees
          </h2>
        </div>

        <div className="mt-10">
          <PricingWindowsPanel />
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="panel flex flex-col p-7 sm:p-8"
          >
            <h3 className="font-heading text-2xl text-foreground">
              Independent delegate
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Register on your own, without a school delegation. Current window
              rate shown below.
            </p>
            <dl className="mt-8 space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-sm text-muted-foreground">
                  Independent registration (includes 1 chaperone)
                </dt>
                <dd className="font-mono text-2xl font-semibold tracking-tight text-foreground">
                  {priceLabel(FEES.independentDelegateCents)}
                </dd>
              </div>
            </dl>
            <Button className="mt-8 self-start" variant="outline" asChild>
              <Link href="/register">Register</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.5,
              delay: 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="panel flex flex-col p-7 sm:p-8"
          >
            <h3 className="font-heading text-2xl text-foreground">
              School delegation
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Sponsors submit delegate counts and experience levels, then pay
              once for the whole delegation. Current window rate shown below.
            </p>
            <dl className="mt-8 space-y-3">
              {(
                [
                  ["Per delegate", FEES.schoolDelegateCents],
                  ["Per each sponsor", FEES.facultyCents],
                  ["School fee (only once)", FEES.schoolFeeCents],
                ] as const
              ).map(([label, cents]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4"
                >
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-mono text-2xl font-semibold tracking-tight text-foreground">
                    {priceLabel(cents)}
                  </dd>
                </div>
              ))}
            </dl>
            <Button className="mt-8 self-start" variant="outline" asChild>
              <Link href="/register">Register</Link>
            </Button>
          </motion.div>
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          Paying by check? Mail to {CHECK_PAYEE.name}, {CHECK_PAYEE.street},{" "}
          {CHECK_PAYEE.cityStateZip}. We do not accept cash. Staff mark a check
          accepted on the admin dashboard once it arrives.{" "}
          <W9DownloadLink />
        </p>
      </div>
    </section>
  );
}
