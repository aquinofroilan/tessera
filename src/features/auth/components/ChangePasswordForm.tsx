import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { PasswordInput } from '@/components/ui/password-input';
import { useChangePassword } from '@/src/features/auth/api/changePassword';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { getApiErrorMessage, getApiErrorStatus } from '@/src/lib/api-error';

const schema = z
  .object({
    currentPassword: z.string().refine((value) => value.trim().length > 0, {
      message: 'Current password is required',
    }),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .refine((value) => value.trim().length > 0, { message: 'New password is required' }),
    confirmPassword: z.string(),
  })
  .refine((values) => values.currentPassword !== values.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password',
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

const passwordFields = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
] as const;

export function ChangePasswordForm() {
  const navigate = useNavigate();
  const mutation = useChangePassword();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    if (mutation.isPending) return;
    const { sessionVersion, logout } = useAuthStore.getState();
    const isCurrentSession = () => useAuthStore.getState().sessionVersion === sessionVersion;
    try {
      await mutation.mutateAsync({ currentPassword, newPassword });
    } catch (error) {
      if (!isCurrentSession()) return;
      if (getApiErrorStatus(error) === 401) {
        logout();
        toast.error('Your session expired. Sign in to change your password.');
        void navigate({ to: '/auth/signin', replace: true });
      } else {
        form.setError('root', {
          message: getApiErrorMessage(error, 'Could not change your password. Try again.'),
        });
      }
      return;
    } finally {
      mutation.reset();
    }

    if (!isCurrentSession()) return;
    form.reset();
    logout();
    toast.success('Password changed. Sign in with your new password.');
    void navigate({ to: '/auth/signin', replace: true });
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-4">
        {passwordFields.map(({ name, label, autoComplete }) => (
          <FormField
            key={name}
            name={name}
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <PasswordInput {...field} autoComplete={autoComplete} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {errors.root?.message && (
          <p role="alert" className="text-destructive text-sm">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Changing password…' : 'Change password'}
        </Button>
      </form>
    </Form>
  );
}
