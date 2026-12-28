"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

const registrationTypes = [
  {
    title: "Independent delegate",
    description:
      "Register yourself for Jr. or HS, rank committees, and pay through Stripe.",
    cta: "Register independently",
    href: "/register",
  },
  {
    title: "School delegation",
    description:
      "Advisors open a school roster, send one-time invites, and track payments.",
    cta: "Register a school",
    href: "/register",
  },
];

export function RegistrationTypesSection() {
  return (
    <section id="registration" className="py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">Paths</p>
          <h2 className="mt-3 font-heading text-3xl text-foreground sm:text-[2.5rem]">
            How you register
          </h2>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {registrationTypes.map((type, index) => (
            <motion.div
              key={type.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.5,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="panel p-7 sm:p-8"
            >
              <h3 className="font-heading text-2xl text-foreground">
                {type.title}
              </h3>
              <p className="mt-3 max-w-[38ch] leading-relaxed text-muted-foreground">
                {type.description}
              </p>
              <Button className="mt-7" variant="outline" asChild>
                <Link href={type.href}>
                  {type.cta}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
