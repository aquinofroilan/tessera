import { PageHeader } from '@/src/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChangePasswordForm } from '@/src/features/auth/components/ChangePasswordForm';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';

export function AccountSettingsPage() {
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.sessionVersion);

  return (
    <DashboardShell>
      <PageHeader
        title="Profile and password"
        description="Review your account details and change your password."
      />
      <div className="w-full max-w-3xl space-y-5 pb-10">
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
