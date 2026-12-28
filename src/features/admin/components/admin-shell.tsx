"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard/admin", labelKey: "admin.dashboard" as const },
  { href: "/dashboard/admin/delegates", labelKey: "admin.delegates" as const },
  { href: "/dashboard/admin/schools", labelKey: "admin.schools" as const },
  { href: "/dashboard/admin/committees", labelKey: "admin.committees" as const },
  {
    href: "/dashboard/admin/assignments",
    labelKey: "admin.assignments" as const,
  },
  { href: "/dashboard/admin/payments", labelKey: "admin.payments" as const },
  { href: "/dashboard/admin/invites", labelKey: "admin.invites" as const },
  { href: "/dashboard/admin/check-in", labelKey: "admin.checkIn" as const },
];

export function AdminShell({
  children,
  activePath,
}: {
  children: React.ReactNode;
  activePath: string;
}) {
  const { t } = useLanguage();

  return (
    <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
      <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
        {links.map((link) => {
          const active =
            link.href === "/dashboard/admin"
              ? activePath === link.href
              : activePath.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "whitespace-nowrap rounded-xl px-4 py-2.5 text-sm transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t(link.labelKey)}
            </Link>
          );
        })}
      </nav>
      <div>{children}</div>
    </div>
  );
}
