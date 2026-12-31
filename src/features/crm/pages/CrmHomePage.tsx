import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  Analytics01Icon,
  Building01Icon,
  CalendarClock,
  Tag,
  UserGroupIcon,
} from '@/components/ui/hugeicons';
import { Link } from '@tanstack/react-router';
import { usePermissions } from '@/src/features/auth/api/permissions';

const crmAreas = [
  {
    title: 'Sales reps',
    description: 'See who can own CRM records and invite workspace members.',
    icon: <UserGroupIcon size={18} />,
    to: '/crm/sales-reps',
    permission: 'user:read',
  },
  {
    title: 'Customers',
    description: 'Manage customer records for sales and billing.',
    icon: <Building01Icon size={18} />,
    to: '/crm/customers',
    permission: 'ar:read',
  },
  {
    title: 'Leads',
    description: 'Capture and qualify new prospects.',
    icon: <Analytics01Icon size={18} />,
    to: '/crm/leads',
  },
  {
    title: 'Opportunities',
    description: 'Track potential deals and expected close dates.',
    icon: <Analytics01Icon size={18} />,
    to: '/crm/opportunities',
  },
  {
    title: 'Pipeline stages',
    description: 'Configure the steps opportunities move through.',
    icon: <CalendarClock size={18} />,
    to: '/crm/pipeline-stages',
  },
  {
    title: 'Lead sources',
    description: 'Manage the choices used to track where leads come from.',
    icon: <Tag size={18} />,
    to: '/crm/lead-sources',
  },
  {
    title: 'Sales pipeline',
    description: 'Review deals by stage and move opportunities through the pipeline.',
    icon: <CalendarClock size={18} />,
    to: '/crm/pipeline',
  },
  {
    title: 'Contacts',
    description: 'Keep customer and prospect details together.',
    icon: <UserGroupIcon size={18} />,
  },
] as const;

export const CrmHomePage = () => {
  const access = usePermissions();
  const permissions = access.data?.permissions ?? [];
  return (
    <DashboardShell
      pageHeader={{
        title: 'CRM',
        description:
          'Build and maintain customer relationships from first conversation through opportunity.',
      }}
    >
      <div className="w-full">
        <section aria-labelledby="crm-getting-started-heading" className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle id="crm-getting-started-heading">
                Customer relationships, connected
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="max-w-3xl text-sm leading-6 text-(--ink-soft)">
                Browse leads and opportunities for the active workspace.
              </p>
            </CardContent>
          </Card>
        </section>

        <section aria-label="CRM areas">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
            {crmAreas.map((area) => (
              <Card key={area.title}>
                <CardHeader className="flex-row items-start gap-3">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-(--ink-soft)"
                    aria-hidden="true"
                  >
                    {area.icon}
                  </span>
                  <div className="min-w-0">
                    <CardTitle>{area.title}</CardTitle>
                    <p className="mt-1 text-sm text-(--ink-soft)">{area.description}</p>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {'to' in area ? (
                    permissions.includes('permission' in area ? area.permission : 'crm:read') && (
                      <Link
                        to={area.to}
                        className="text-sm font-medium underline underline-offset-4"
                      >
                        View {area.title.toLowerCase()}
                      </Link>
                    )
                  ) : (
                    <span className="text-xs text-(--muted)">In development</span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
};
