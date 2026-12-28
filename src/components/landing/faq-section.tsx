"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What is the difference between SICMUN Jr. and SICMUN HS?",
    answer:
      "SICMUN Jr. is for grades 6–8. SICMUN HS is for grades 9–12. Each conference has its own committees, fees, and registration records.",
  },
  {
    question: "Who can register independently?",
    answer:
      "Any eligible student can register independently for the conference that matches their grade band, including students whose school is not sending a delegation.",
  },
  {
    question: "How do school delegations work?",
    answer:
      "A school sponsor creates a Jr. or HS delegation, then sends secure one-time invitation links. Students accept the invite, complete registration, and pay individually through Stripe.",
  },
  {
    question: "Are invitation links reusable?",
    answer:
      "No. Each invite is unique, hashed at rest, optionally locked to one email, expiring, revocable, and single-use.",
  },
  {
    question: "Is there a school-pay invoice option?",
    answer:
      "Not in this version. Sponsors manage the roster and invites; each student pays their own registration fee.",
  },
  {
    question: "When will I receive my committee assignment?",
    answer:
      "Assignments are released closer to conference. You'll see them in your delegate dashboard and receive an email.",
  },
  {
    question: "Are dietary and accessibility accommodations available?",
    answer:
      "Yes. During registration you can list dietary restrictions and accessibility needs. Our team reviews every request.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Everything you need to know about registering for SICMUN IX.
          </p>
        </div>

        <div className="mx-auto mt-16 max-w-3xl">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
