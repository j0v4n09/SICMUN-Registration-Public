import type { Metadata } from "next";
import Link from "next/link";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Code of Conduct",
  description:
    "SICMUN Code of Conduct for delegates, advisors, and chaperones.",
};

const RULES = [
  "The individual who is present the day of the conference must be the same participant who was registered for the conference through SICMUN’s website. No other individual may pose as the participant at any time.",
  "SICMUN will not tolerate any discrimination based on gender, race, nationality, age, religion, physical disability, etc.",
  "Delegates may not take pictures or record anything during the committee sessions.",
  "All Participants must respect the diplomatic protocol; therefore, they will maintain proper oral, body language, and behavior at all times. Their interactions with Delegates, members of the Secretariat, Faculty Advisors, and Organizing Committee will be formal and respectful throughout the entire educational event.",
  "It is prohibited to establish direct communication between the different Delegations during the formal debate within the committees, this includes direct speech, side talk, among others. Delegates may send topic-related notes to co-chairs and other delegates through a Page, any personal or non-topic related message will be delivered directly to the Chair and this will result in a Warning for the delegate who wrote it.",
  "The Dress Code for all participants is formal Western Attire.",
  "The times established in the SICMUN IX Schedule must be strictly adhered to. Delegates must be punctual to all activities. At the beginning of each session, if the delegate isn’t present during roll call, they will be considered tardy. In the event that a participant does not attend a session, they must submit a written note explaining the reason for said absence.",
  "Delegates may not leave their committee while they are in session. If necessary, the Delegate may withdraw momentarily, informing the DIAS by written means of the reason for their departure.",
  "Any impediment to the proper development of the academic meeting will result in the expulsion of who has caused it and a warning to the educational institution to which they belong. All decisions of the Organizing Committee are final and unappealable.",
  "Headphones are not allowed throughout the duration of the conference. Cellphones are not allowed with the exception of the lunch period. One laptop per block will be allowed to be used during unmoderated caucus. The use of AI is strictly prohibited.",
] as const;

export default function CodeOfConductPage() {
  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="border-b border-border/60 bg-card/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <SicmunLogo href="/" size="sm" />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/register">Back to registration</Link>
          </Button>
        </div>
      </div>

      <article className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
        <div>
          <p className="eyebrow">Legal</p>
          <h1 className="mt-3 font-heading text-3xl text-foreground sm:text-4xl">
            Code of Conduct
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            All SICMUN delegates, advisors, and chaperones agree to this code
            when registering.
          </p>
        </div>

        <ol className="list-decimal space-y-5 pl-5 text-sm leading-relaxed text-muted-foreground marker:font-medium marker:text-foreground">
          {RULES.map((rule) => (
            <li key={rule} className="pl-2">
              <span className="text-foreground/90">{rule}</span>
            </li>
          ))}
        </ol>

        <section className="space-y-3 border-t border-border/70 pt-8 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">Enforcement</h2>
          <p>
            Delegates are expected to behave in the professional, respectful
            manner of a Model United Nations member. Failure to comply with this
            Code of Conduct may result in disciplinary measures, ranging from a
            formal warning to the cancellation of participation, as well as the
            denial or withdrawal of any awards or recognitions, whether pending
            or already granted. These measures may be applied at any time during
            the event, including in common areas, and in any activity related to
            the conference that takes place before, during, or after it.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">Contact</h2>
          <p>
            Report concerns to{" "}
            <a
              href="mailto:registration@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              Registration Team &lt;registration@example.com&gt;
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
