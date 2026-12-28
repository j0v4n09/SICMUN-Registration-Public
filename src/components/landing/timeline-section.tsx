const timelineEvents = [
  {
    date: "September 22, 2026",
    title: "Priority registration opens",
    description:
      "Discounted fees apply only if payment is received or check is sent by October 11.",
  },
  {
    date: "October 12, 2026",
    title: "Standard registration begins",
    description:
      "Priority window closes. Prices auto-update to standard rates when you pay.",
  },
  {
    date: "November 9, 2026",
    title: "Standard registration closes",
    description: "Last day of the standard window.",
  },
  {
    date: "December 14, 2026 – January 11, 2027",
    title: "Late registration",
    description:
      "Limited seats. Assignment flexibility may be reduced. Final deadline for registrations and payments.",
  },
  {
    date: "To be announced",
    title: "Assignments released",
    description: "Committee and country assignments sent to delegates.",
  },
  {
    date: "To be announced",
    title: "Conference",
    description: "SICMUN weekend at the host venue.",
  },
];

export function TimelineSection() {
  return (
    <section id="timeline" className="border-t border-border py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">Timeline</p>
          <h2 className="mt-3 font-heading text-3xl text-foreground sm:text-4xl">
            Key dates
          </h2>
        </div>

        <ol className="mt-12 divide-y divide-border border-y border-border">
          {timelineEvents.map((event) => (
            <li
              key={event.title}
              className="grid gap-2 py-6 sm:grid-cols-[14rem_1fr] sm:gap-8"
            >
              <p className="text-sm text-muted-foreground">{event.date}</p>
              <div>
                <h3 className="font-heading text-xl text-foreground">
                  {event.title}
                </h3>
                <p className="mt-1 text-muted-foreground">{event.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
