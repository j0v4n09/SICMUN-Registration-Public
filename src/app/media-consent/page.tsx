import type { Metadata } from "next";
import Link from "next/link";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Policy for the Use of Image and Voice of Minor Participants",
  description:
    "SICMUN / Example Organizer LLC policy for the use of image and voice of minor participants.",
};

const AUTHORIZED_USES = [
  "educational purposes;",
  "institutional communications;",
  "documentation of SICMUN activities and participant experiences;",
  "promotion of future SICMUN events and related educational programs;",
  "presentations, event recap materials, newsletters, and institutional communications;",
  "fundraising and sponsorship materials related to SICMUN or the Organizer educational initiatives; and",
  "informational and promotional materials.",
] as const;

const AUTHORIZED_CHANNELS = [
  "official the Organizer and SICMUN websites;",
  "official social media accounts;",
  "event recap videos;",
  "newsletters;",
  "institutional and academic presentations;",
  "press and institutional communications;",
  "printed or digital informational or promotional materials;",
  "digital publications and online communication platforms; and",
  "other media, formats, distribution channels, and technologies consistent with the purposes described in this policy.",
] as const;

const NO_AUTH_MEASURES = [
  "excluding the participant from photographs specifically intended for publication;",
  "cropping the participant from an image;",
  "blurring or masking the participant’s face; or",
  "refraining from publishing the material.",
] as const;

const SCHOOL_RESPONSIBILITIES = [
  "acknowledge that they have read and understood this policy;",
  "obtain the applicable parent or legal guardian authorization for their participating students; and",
  "confirm to the Organizer, on or before the SICMUN event, which students are authorized and which students are not authorized.",
] as const;

export default function MediaConsentPage() {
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
            Policy for the Use of Image and Voice of Minor Participants
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            SICMUN · Example Organizer LLC
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            1. Purpose of this Policy
          </h2>
          <p>
            During SICMUN, photographs, video recordings, and audio recordings
            may be taken as part of the documentation of committees, academic
            sessions, ceremonies, awards, cultural activities, and other event
            experiences. Because many SICMUN participants are minors, Example Organizer LLC is committed to using identifiable images and
            voice recordings responsibly and only when the appropriate parent or
            legal guardian authorization has been obtained.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            2. Authorized Uses
          </h2>
          <p>
            When parent or legal guardian authorization has been obtained,
            either by the parent/guardian or through the student’s school
            representative who has already obtained such permission from the
            parent, Example Organizer LLC may capture, reproduce, edit,
            adapt, publish, display, and distribute photographs, video
            recordings, and/or audio recordings in which the minor participant
            is identifiable.
          </p>
          <p className="text-foreground/90">
            Such materials may be used for SICMUN- and the Organizer-related:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            {AUTHORIZED_USES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            3. Authorized Channels
          </h2>
          <p>Authorized materials may be published through communication channels including:</p>
          <ul className="list-disc space-y-2 pl-5">
            {AUTHORIZED_CHANNELS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            The foregoing list is illustrative and non-exhaustive. Authorization
            is intended to cover the use of authorized materials through media,
            platforms, formats, and technologies that currently exist, whether
            or not specifically listed in this policy, as well as those that may
            be developed, introduced, or become available in the future and are
            not yet known or widely used when authorization is granted. This
            includes future methods of recording, editing, reproducing,
            publishing, distributing, displaying, storing, and presenting
            photographs, video, and audio, provided that their use remains
            within the purposes of this policy, the scope of the authorization
            provided, and applicable law.
          </p>
          <p>
            Photographers, videographers, social media providers, cloud storage
            providers, website providers, and other vendors supporting SICMUN
            may access or process such materials only as necessary to provide
            services on behalf of the Organizer, subject to applicable agreements and
            privacy requirements.
          </p>
          <p>
            Authorization to use a participant&apos;s image or voice is granted
            to Example Organizer LLC and does not provide unrelated third
            parties with an independent right to use or exploit that material.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            4. Participants Without Authorization
          </h2>
          <p>
            A parent or legal guardian may choose not to authorize the public
            use of their child&apos;s identifiable image or voice. Choosing not
            to provide authorization does not affect a student&apos;s
            registration, eligibility, access, or participation in SICMUN.
          </p>
          <p>
            Because SICMUN is a group educational event, general photographs or
            video may still be taken during activities. When a participant does
            not have authorization, the Organizer will use reasonable measures to avoid
            publicly distributing identifiable material involving that
            participant.
          </p>
          <p className="text-foreground/90">These measures may include:</p>
          <ul className="list-disc space-y-2 pl-5">
            {NO_AUTH_MEASURES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            5. Conditions of Use
          </h2>
          <p>
            Example Organizer LLC will seek to use the image and voice of
            minor participants in a respectful, accurate, and age-appropriate
            manner consistent with the educational character of SICMUN. the Organizer will
            not intentionally publish unnecessary personal identifiers together
            with a minor participant&apos;s image, including personal contact
            information or precise location information.
          </p>
          <p>
            Authorization is granted without financial compensation to the
            participant or parent/legal guardian. Providing authorization does
            not require the Organizer to use or publish any photograph, video, or audio
            recording.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            6. Authorization Process
          </h2>
          <p>
            If registering as an independent, by selecting an option during
            registration, the parent or legal guardian certifies that the
            information provided is accurate, that they have read and understood
            this document, and that the selection reflects their voluntary
            decision.
          </p>
          <p>
            If registering a delegation, participating schools are responsible
            for confirming with parents or legal guardians whether each
            participating student is authorized or not authorized for the use of
            an identifiable image and voice consistent with this policy. School
            representatives registering a delegation will be asked to:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            {SCHOOL_RESPONSIBILITIES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            Example Organizer LLC will use the authorization status
            provided by the school to manage photography, video, and publication
            during the event.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">
            7. Term and Withdrawal
          </h2>
          <p>
            Unless a shorter period is required by applicable law or adopted by
            Example Organizer LLC, an authorization may remain effective
            for up to thirty (30) years from the date on which consent is
            provided.
          </p>
          <p>
            A parent or legal guardian may request withdrawal of authorization
            for future uses by contacting:
          </p>
          <p className="text-foreground/90">
            Program Director
            <br />
            Director of Communication
            <br />
            Example Organizer
            <br />
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
          </p>
          <p>
            Once a valid written withdrawal request has been processed, the Organizer will
            stop making new identifiable publications within its control and
            will address existing digital materials when reasonably practicable
            and legally required. Withdrawal does not retroactively invalidate
            uses that were lawful before the request was received and processed.
          </p>
        </section>

        <section className="space-y-3 border-t border-border/70 pt-8 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">8. Questions</h2>
          <p>
            Questions regarding this policy or the use of a participant&apos;s
            image or voice may be directed to Example Organizer LLC
            through{" "}
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
