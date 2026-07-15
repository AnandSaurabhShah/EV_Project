import { AppShell } from "@/components/app/app-shell";
import { LiveProvider } from "@/components/app/live-provider";
import { QueryProvider } from "@/components/app/query-provider";
import { requireSession } from "@/lib/auth/session";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const user = {
    id: session.sub,
    email: session.email,
    name: session.name,
    role: session.role,
    roleId: session.roleId,
    permissions: session.permissions
  };

  return (
    <QueryProvider>
      <LiveProvider>
        <AppShell user={user}>{children}</AppShell>
      </LiveProvider>
    </QueryProvider>
  );
}
