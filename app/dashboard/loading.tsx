import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-emerald-100" />
        <DashboardSkeleton />
      </div>
    </div>
  );
}
