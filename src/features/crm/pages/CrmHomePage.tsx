import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell'
import { Analytics01Icon, CalendarClock, UserGroupIcon } from '@/components/ui/hugeicons'

const crmAreas = [
  {
    title: 'Leads and opportunities',
    description: 'Qualify prospects and keep potential deals moving.',
    icon: <Analytics01Icon size={ 18 } />,
  },
  {
    title: 'Sales pipeline',
    description: 'See active opportunities by stage as the pipeline takes shape.',
    icon: <CalendarClock size={ 18 } />,
  },
  {
    title: 'Contacts',
    description: 'Keep customer and prospect details together.',
    icon: <UserGroupIcon size={ 18 } />,
  },
] as const

export function CrmHomePage ()
{
  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 border-b border-(--rule) pb-6">
          <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
            CRM
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] text-(--ink-soft)">
            Build and maintain customer relationships from first conversation through opportunity.
          </p>
        </header>

        <section aria-labelledby="crm-getting-started-heading" className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle id="crm-getting-started-heading">Customer relationships, connected</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="max-w-3xl text-sm leading-6 text-(--ink-soft)">
                The CRM workspace is ready. Lead and opportunity tracking, pipeline management,
                contacts, and sales activity views are being added as the module is built out.
              </p>
            </CardContent>
          </Card>
        </section>

        <section aria-label="CRM areas in development">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
            { crmAreas.map( ( area ) => (
              <Card key={ area.title }>
                <CardHeader className="flex-row items-start gap-3">
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-(--ink-soft)"
                    aria-hidden="true"
                  >
                    { area.icon }
                  </span>
                  <div className="min-w-0">
                    <CardTitle>{ area.title }</CardTitle>
                    <p className="mt-1 text-sm text-(--ink-soft)">{ area.description }</p>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <span className="font-mono text-[10px] tracking-[0.12em] text-(--muted) uppercase">
                    In development
                  </span>
                </CardContent>
              </Card>
            ) ) }
          </div>
        </section>
      </div>
    </DashboardShell>
  )
}
