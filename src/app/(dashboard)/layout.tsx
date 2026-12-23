import { AppSidebar } from "@/components/layout/app-sidebar";
import { requireUser } from "@/server/auth/dal";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="flex min-h-screen">
      <AppSidebar user={{ name: user.name, email: user.email }} />
      <main className="min-w-0 flex-1 bg-muted/30 p-6">{children}</main>
    </div>
  );
}