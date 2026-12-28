import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Privacy Notice | SICMUN",
  description:
    "SICMUN Privacy Notice — Example Organizer LLC, Version 1.0, September 2026.",
};

function Section({
  number,
  title,
  children,
}: {
  number: number | string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <h2 className="font-heading text-lg text-foreground">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}

export default function PrivacyPolicyPage() {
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
            Privacy Notice
          </h1>
          <p className="mt-2 text-base font-medium text-foreground">SICMUN</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Example Organizer LLC
            <br />
            Version 1.0 · September 2026
          </p>
        </div>

        <Section number={1} title="Identity of the Data Controller">
          <p>
            SICMUN is an educational Model United Nations program organized and
            administered by Example Organizer LLC (&quot;the Organizer&quot;).
          </p>
          <p>
            For SICMUN operations, Example Organizer LLC is the data
            controller responsible for the processing of personal data collected
            through the SICMUN website, registration forms, digital platforms,
            communications, payment processes, conference activities, and related
            services, in accordance with applicable United States federal and
            state laws.
          </p>
          <ul className="list-none space-y-1 pl-0">
            <li>
              <span className="text-foreground/90">Data Controller:</span>{" "}
              Example Organizer LLC
            </li>
            <li>
              <span className="text-foreground/90">Address:</span> 123 Example St, Example City, TX 00000, USA
            </li>
            <li>
              <span className="text-foreground/90">Email:</span>{" "}
              <a
                href="mailto:privacy@example.com"
                className="text-primary underline-offset-2 hover:underline"
              >
                privacy@example.com
              </a>
            </li>
            <li>
              <span className="text-foreground/90">Phone:</span>{" "}
              <a
                href="tel:+15550100000"
                className="text-primary underline-offset-2 hover:underline"
              >
                (555) 010-0000
              </a>
            </li>
          </ul>
          <p>
            For purposes of this Privacy Notice, references to &quot;SICMUN,&quot;
            &quot;Example Organizer,&quot; &quot;the Organizer,&quot; &quot;we,&quot;
            &quot;us,&quot; or &quot;our&quot; refer to Example Organizer
            LLC in connection with SICMUN.
          </p>
        </Section>

        <Section number={2} title="Who This Privacy Notice Applies To">
          <p>
            This Privacy Notice applies to personal data collected in connection
            with SICMUN from individuals with whom the Organizer maintains or may maintain
            an educational, academic, administrative, commercial, or collaborative
            relationship, including, among others:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>students and participants;</li>
            <li>parents and legal guardians;</li>
            <li>Faculty, teachers, advisors, and chaperones;</li>
            <li>school administrators and personnel of educational institutions;</li>
            <li>conference staff, volunteers, and collaborators;</li>
            <li>prospective participants and families;</li>
            <li>vendors and service providers;</li>
            <li>
              users of the SICMUN website, forms, digital platforms, and
              communication channels.
            </li>
          </ul>
          <p>
            Because SICMUN may involve minors, the Organizer recognizes the special
            responsibility involved in processing information relating to children
            and adolescents. When required by applicable law, personal data
            relating to minors will be processed with the knowledge, authorization,
            or verifiable consent of a parent or legal guardian.
          </p>
        </Section>

        <Section number={3} title="Personal Data We May Collect">
          <p>
            Depending on the nature of the participant&apos;s relationship with
            SICMUN, the Organizer may collect the following categories of personal data:
          </p>
          <h3 className="pt-1 text-sm font-semibold text-foreground">
            Identification Data
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>full name;</li>
            <li>age and date of birth;</li>
            <li>sex, when reasonably necessary for program administration;</li>
            <li>nationality;</li>
            <li>photograph;</li>
            <li>signature;</li>
            <li>
              information contained in identification or travel documents when
              required for a related activity.
            </li>
          </ul>
          <h3 className="pt-1 text-sm font-semibold text-foreground">
            Contact Information
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>home or mailing address;</li>
            <li>email address;</li>
            <li>telephone number;</li>
            <li>contact information of parents or legal guardians;</li>
            <li>emergency contact information.</li>
          </ul>
          <h3 className="pt-1 text-sm font-semibold text-foreground">
            Academic and School Information
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>educational institution;</li>
            <li>academic level and school grade;</li>
            <li>Model United Nations experience;</li>
            <li>
              delegation, committee, country assignment, or other
              conference-related academic information;
            </li>
            <li>
              information reasonably necessary to organize and administer SICMUN.
            </li>
          </ul>
          <h3 className="pt-1 text-sm font-semibold text-foreground">
            Administrative, Financial, and Transaction Information
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>billing information;</li>
            <li>payment and transaction information;</li>
            <li>refund information;</li>
            <li>
              information reasonably necessary to document registration, payment,
              or participation.
            </li>
          </ul>
          <p>
            the Organizer will not request financial, identification, or other personal
            information that is not reasonably necessary for the corresponding
            SICMUN activity, service, or relationship.
          </p>
        </Section>

        <Section number={4} title="Sensitive Personal Data">
          <p>
            When reasonably necessary to protect the safety, health, accessibility,
            or well-being of participants, SICMUN may require certain sensitive or
            special-category information, including:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>allergies;</li>
            <li>relevant medical conditions;</li>
            <li>medications;</li>
            <li>dietary restrictions related to health conditions;</li>
            <li>information necessary to respond to emergencies;</li>
            <li>special assistance or accessibility needs.</li>
          </ul>
          <p>
            the Organizer will limit the processing of such information to what is
            reasonably necessary for participant safety, accessibility, conference
            administration, and emergency response. When applicable law requires
            express consent or another specific authorization, the Organizer will request it
            through an appropriate physical or electronic mechanism.
          </p>
        </Section>

        <Section number={5} title="Primary Purposes of Processing">
          <p>
            Personal data collected in connection with SICMUN may be used for
            purposes necessary to administer the conference and the relationship
            with participants, families, schools, Faculty, and collaborators,
            including:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              identifying participants, parents, guardians, Faculty, school
              representatives, staff, and collaborators;
            </li>
            <li>responding to requests for information;</li>
            <li>managing registration, enrollment, and participation;</li>
            <li>creating academic and administrative conference records;</li>
            <li>
              assigning delegations, committees, countries, roles, or other
              conference responsibilities;
            </li>
            <li>
              communicating schedules, preparation materials, conference
              information, and operational updates;
            </li>
            <li>
              coordinating with schools, universities, conference venues, and
              service providers;
            </li>
            <li>responding to emergencies and participant safety matters;</li>
            <li>
              managing payments, refunds, invoices, and related administrative
              processes;
            </li>
            <li>providing follow-up before, during, and after SICMUN;</li>
            <li>
              complying with contractual, administrative, tax, regulatory, and
              legal obligations;
            </li>
            <li>
              evaluating and improving SICMUN and related educational programs.
            </li>
          </ul>
        </Section>

        <Section number={6} title="Secondary Purposes">
          <p>the Organizer may also use certain personal data to:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              communicate future SICMUN editions, educational programs, events,
              and opportunities;
            </li>
            <li>send institutional information;</li>
            <li>
              maintain communication with former participants, families, schools,
              and educational communities;
            </li>
            <li>conduct satisfaction surveys;</li>
            <li>prepare statistics and internal analyses;</li>
            <li>develop and improve educational programs and services.</li>
          </ul>
          <p>
            Individuals may request that their personal data not be used for these
            secondary purposes by contacting{" "}
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
            . Refusal to allow processing for secondary purposes will not affect
            participation in SICMUN.
          </p>
        </Section>

        <Section number={7} title="Children Under 13 and Other Minors">
          <p>
            SICMUN is primarily designed for students and may include participants
            who are minors. the Organizer therefore applies heightened care to personal
            information relating to minors.
          </p>
          <p>
            If SICMUN permits a child under 13 to provide personal information
            online directly to the Organizer, or if the Organizer otherwise has actual knowledge that
            it is collecting personal information online directly from a child
            under 13, the Organizer will follow the requirements of the Children&apos;s
            Online Privacy Protection Act and Rule (COPPA), as applicable.
          </p>
          <p>
            Before collecting personal information online directly from a child
            under 13, except where a legal exception applies, the Organizer will:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              provide the child&apos;s parent or legal guardian with direct notice
              of the information practices applicable to the child;
            </li>
            <li>
              obtain verifiable parental consent before collecting, using, or
              disclosing the child&apos;s personal information;
            </li>
            <li>
              give the parent or legal guardian the opportunity to review the
              child&apos;s personal information and request its deletion;
            </li>
            <li>
              allow the parent or legal guardian to refuse further collection or
              use of the child&apos;s personal information;
            </li>
            <li>
              avoid conditioning participation on the child providing more
              personal information than is reasonably necessary;
            </li>
            <li>
              maintain reasonable procedures designed to protect the
              confidentiality, security, and integrity of the child&apos;s
              personal information;
            </li>
            <li>
              retain the child&apos;s personal information only for as long as
              reasonably necessary for the purpose for which it was collected and
              applicable legal obligations.
            </li>
          </ul>
          <p>
            Where information about a minor is provided by a parent, legal
            guardian, school, or other authorized adult rather than collected
            online directly from the child, the Organizer will process that information in
            accordance with this Privacy Notice and applicable law.
          </p>
          <p>
            Making this Privacy Notice available does not replace any direct
            parental notice, verifiable parental consent, school authorization, or
            other specific consent that may be required by applicable law.
          </p>
        </Section>

        <Section
          number={8}
          title="SICMUN Conference Operations and Educational Activities"
        >
          <p>
            Operating SICMUN may require certain personal data to be shared with
            third parties that are reasonably necessary to provide the conference,
            educational activities, participant services, or related operations.
          </p>
          <p>
            Depending on the activity, these third parties may include:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>participating educational institutions and schools;</li>
            <li>universities and conference venues;</li>
            <li>
              conference organizers, academic partners, and program collaborators;
            </li>
            <li>
              technology, registration, payment, and communication service
              providers;
            </li>
            <li>
              insurance, medical, emergency, security, or accessibility providers
              when applicable;
            </li>
            <li>
              vendors providing food, transportation, lodging, activities, or
              other services when applicable;
            </li>
            <li>
              governmental, law-enforcement, health, or safety authorities when
              legally required.
            </li>
          </ul>
          <p>
            the Organizer will endeavor to share only the information reasonably necessary
            for the corresponding purpose and will take reasonable steps to use
            service providers capable of protecting the information they receive.
          </p>
        </Section>

        <Section number={9} title="Disclosure and Transfer of Personal Data">
          <p>
            Example Organizer LLC may disclose or transfer personal data
            when reasonably necessary to fulfill the purposes described in this
            Privacy Notice, administer SICMUN, perform a contractual or
            educational relationship, provide a requested service, protect
            participants, or comply with a legal obligation.
          </p>
          <p>
            When applicable law requires consent for a particular disclosure or
            transfer, the Organizer will request such consent before making it.
          </p>
          <p>
            the Organizer does not sell personal information collected from SICMUN
            participants, families, schools, Faculty, or collaborators.
          </p>
        </Section>

        <Section number={10} title="Website, Forms, Cookies, and Digital Tools">
          <p>SICMUN and the Organizer may collect information through:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>the SICMUN website;</li>
            <li>electronic registration and consent forms;</li>
            <li>email;</li>
            <li>conference administration systems;</li>
            <li>
              the Organizer Hub or other relationship-management systems, when used;
            </li>
            <li>communication tools;</li>
            <li>QR codes;</li>
            <li>applications or platforms used to administer SICMUN.</li>
          </ul>
          <p>
            When the SICMUN website uses cookies, persistent identifiers,
            analytics tools, plug-ins, or similar technologies, the Organizer will provide
            information regarding their use and, when required, appropriate
            choices or controls.
          </p>
          <p>
            If COPPA applies, the Organizer will account in its privacy practices for
            personal information collected online from children under 13 by
            third-party plug-ins, service providers, or other operators acting
            through the SICMUN website or online services, as required by
            applicable law.
          </p>
        </Section>

        <Section number={11} title="the Organizer Hub and Relationship Management">
          <p>
            Example Organizer LLC may use technological tools and internal
            systems, including the Organizer Hub, to manage SICMUN relationships with
            schools, students, families, Faculty, staff, prospective participants,
            and collaborators.
          </p>
          <p>
            These systems may be used to register contacts, administer
            participation, document communications, manage payments and
            operational follow-up, maintain institutional relationship histories,
            and improve service. Access will be limited to authorized persons
            according to their responsibilities.
          </p>
        </Section>

        <Section number={12} title="Use of Image, Voice, and Audiovisual Material">
          <p>
            During SICMUN, photographs, video recordings, audio recordings, or
            other audiovisual materials may be created. the Organizer may request
            authorization to use such materials for educational, informational,
            institutional, documentary, or promotional purposes, including
            publication on websites, presentations, printed materials, digital
            media, and official social media channels.
          </p>
          <p>
            Authorization for promotional or advertising use of an
            individual&apos;s image or voice will be requested separately when
            applicable and is not a general condition for participation in SICMUN.
          </p>
          <p>
            For minors, authorization must be granted by a parent, legal guardian,
            or other legally authorized representative when required by applicable
            law. the Organizer will endeavor to ensure that use of images and audiovisual
            material respects the dignity, integrity, and privacy of participants.
          </p>
        </Section>

        <Section number={13} title="Protection and Retention of Information">
          <p>
            Example Organizer LLC will adopt reasonable administrative,
            technical, and physical measures designed to protect personal data
            against loss, misuse, unauthorized access, disclosure, alteration, or
            destruction.
          </p>
          <p>
            Access to information will be limited to persons who reasonably need
            it to perform their duties or provide services related to SICMUN.
          </p>
          <p>
            Personal data will be retained only for the period reasonably
            necessary to fulfill the purposes for which it was collected and to
            comply with applicable administrative, tax, contractual, regulatory,
            safety, or legal obligations. When information is no longer reasonably
            necessary, the Organizer will delete, anonymize, or otherwise dispose of it
            using reasonable measures.
          </p>
        </Section>

        <Section number={14} title="Privacy Rights">
          <p>
            Depending on the individual&apos;s state of residence and the
            circumstances of the processing, participants, parents, legal
            guardians, and other data subjects may have rights under applicable
            United States federal or state privacy laws.
          </p>
          <p>
            Such rights may include, when applicable, rights to request access to,
            correction of, or deletion of personal information, information
            regarding certain processing or disclosures, limitations on certain
            uses, or withdrawal of consent where legally permitted.
          </p>
          <p>
            Parents or legal guardians of children under 13 whose personal
            information is subject to COPPA may also have the right to review the
            child&apos;s personal information, request deletion, and refuse to
            permit further collection or use, subject to applicable law.
          </p>
          <p>
            Requests may be submitted to:{" "}
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
          </p>
          <p>
            A request should contain sufficient information to identify the person
            making the request and enable the Organizer to locate the relevant records,
            together with a clear description of the requested action. the Organizer may
            take reasonable steps to verify identity or parental/legal authority
            before acting on a request.
          </p>
        </Section>

        <Section
          number={15}
          title="Withdrawal of Consent, Communication Preferences, and Other Requests"
        >
          <p>
            An individual or, when applicable, a parent or legal guardian may
            request, when legally permitted:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>withdrawal of previously granted consent;</li>
            <li>
              limitations on certain uses or disclosures of personal information;
            </li>
            <li>discontinuation of promotional or institutional communications;</li>
            <li>objection to certain secondary purposes;</li>
            <li>exercise of other rights recognized under applicable law.</li>
          </ul>
          <p>
            Requests may be submitted to{" "}
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
            . Any withdrawal or limitation remains subject to legal, contractual,
            administrative, tax, safety, or security obligations that justify or
            require continued retention or processing of certain information.
          </p>
        </Section>

        <Section number={16} title="Changes to This Privacy Notice">
          <p>
            Example Organizer LLC may modify or update this Privacy Notice
            as a result of legal changes, changes to SICMUN operations, new
            technologies, new service providers, or evolution of the program.
          </p>
          <p>
            The current version should remain available through the official
            SICMUN website or other official SICMUN digital channels. When changes
            are material, the Organizer may also communicate them through email or other
            available contact methods.
          </p>
        </Section>

        <Section number={17} title="Contact">
          <p>
            For questions, requests, or comments regarding privacy and personal
            data protection in connection with SICMUN:
          </p>
          <p>
            Example Organizer LLC
            <br />
            123 Example St.
            <br />
            Example City, TX 00000, USA
            <br />
            Email:{" "}
            <a
              href="mailto:privacy@example.com"
              className="text-primary underline-offset-2 hover:underline"
            >
              privacy@example.com
            </a>
            <br />
            Phone:{" "}
            <a
              href="tel:+15550100000"
              className="text-primary underline-offset-2 hover:underline"
            >
              (555) 010-0000
            </a>
          </p>
        </Section>

        <section className="space-y-3 border-t border-border/70 pt-8 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-heading text-lg text-foreground">Consent</h2>
          <p>
            When applicable law requires express consent, verifiable parental
            consent, or another specific authorization for the collection, use,
            disclosure, or processing of personal information, Example Organizer LLC will request and document such consent or authorization
            through appropriate physical or electronic mechanisms.
          </p>
          <p>
            Making this Privacy Notice available does not replace any direct notice
            or specific consent that must legally be obtained, including any
            verifiable parental consent required under COPPA.
          </p>
          <p>
            Specific consents and authorizations may be requested and documented
            through separate physical or electronic mechanisms, including the
            digital systems and platforms used by SICMUN and the Organizer.
          </p>
        </section>

        <footer className="border-t border-border/70 pt-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            Example Organizer LLC
          </p>
          <p className="mt-1 italic">
            Educational experiences that transform lives.
          </p>
          <p className="mt-4 text-xs">
            SICMUN Privacy Notice · Version 1.0 · September 2026
          </p>
        </footer>
      </article>
    </div>
  );
}
