import type { Metadata } from "next";
import Link from "next/link";
import {
  getAdminDashboardStats,
  getAdminRecentActivity,
  getMyAdminNotificationPreference,
} from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminNotificationToggle } from "@/features/admin/components/admin-notification-toggle";
import { formatCurrency, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [statsResult, activityResult, notifyResult] = await Promise.all([
    getAdminDashboardStats(),
    getAdminRecentActivity(),
    getMyAdminNotificationPreference(),
  ]);

  const stats = statsResult.success
    ? statsResult.data
    : {
        totalDelegates: 0,
        totalSchools: 0,
        pendingRegistrations: 0,
        paidRegistrations: 0,
        revenueCents: 0,
        registrationsToday: 0,
        checkedIn: 0,
        activeInvites: 0,
      };

  const cards = [
    ["Total delegates", stats.totalDelegates],
    ["Total schools", stats.totalSchools],
    ["Pending", stats.pendingRegistrations],
    ["Paid", stats.paidRegistrations],
    ["Revenue", formatCurrency(stats.revenueCents)],
    ["Today", stats.registrationsToday],
    ["Checked in", stats.checkedIn],
    ["Active invites", stats.activeInvites],
  ] as const;

  return (
    <AdminShell activePath="/dashboard/admin">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live conference operations across SICMUN Jr. and SICMUN HS.
          </p>
        </div>

        {!statsResult.success ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
            {statsResult.error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(([label, value]) => (
            <div key={label} className="panel p-5">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="panel p-6">
            <h2 className="font-heading text-lg text-foreground">
              Recent registrations
            </h2>
            <div className="mt-4 space-y-3">
              {activityResult.success && activityResult.data.length > 0 ? (
                activityResult.data.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 border-b border-border/40 pb-3 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No recent activity yet.
                </p>
              )}
            </div>
          </section>

          <div className="space-y-6">
            {notifyResult.success ? (
              <AdminNotificationToggle
                initialEnabled={notifyResult.data.enabled}
                email={notifyResult.data.email}
              />
            ) : null}

            <section className="panel space-y-3 p-6">
              <h2 className="font-heading text-lg text-foreground">
                Quick links
              </h2>
              {[
                ["/dashboard/admin/committees", "Manage committees"],
                ["/dashboard/admin/assignments", "Run assignments"],
                ["/dashboard/admin/check-in", "Open check-in"],
                ["/dashboard/admin/delegates", "Browse delegates"],
                [
                  "/dashboard/admin/payments",
                  "Review payments & accept checks",
                ],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="block rounded-xl border border-border px-4 py-3 text-sm transition-colors hover:bg-muted/40"
                >
                  {label}
                </Link>
              ))}
            </section>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
