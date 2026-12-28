import { SiteHeaderServer } from "@/components/layout/site-header-server";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] bg-background">
      <SiteHeaderServer />
      {children}
    </div>
  );
}
