import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChangePasswordForm } from '@/src/features/auth/components/ChangePasswordForm';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';

export function AccountSettingsPage() {
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.sessionVersion);

  return (
    <DashboardShell>
      <div className="mx-auto w-full max-w-3xl space-y-5 pb-10">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-(--rule) pb-6">
          <h1 className="font-display text-4xl font-light tracking-tight">Account settings</h1>
          <Button asChild variant="outline">
            <Link to="/account/settings/sessions">Active sessions</Link>
          </Button>
        </header>
        {user && (
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>
                {user.firstName} {user.lastName}
              </p>
              <p className="break-all text-(--muted)">{user.email}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>You’ll be signed out after changing your password.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm key={session} />
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
