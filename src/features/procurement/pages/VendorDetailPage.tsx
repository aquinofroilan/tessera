import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell'
import { VendorDeactivateDialog } from '@/src/features/procurement/components/VendorDeactivateDialog'
import { useVendor } from '@/src/features/procurement/api/vendors'
import { toastApiError } from '@/src/lib/api-error'

type VendorDetailPageProps = Readonly<{
  vendorId: string
}>

function DetailItem ( { label, children }: Readonly<{ label: string; children: ReactNode }> )
{
  return (
    <div className="grid gap-1 border-b border-rule-soft py-3 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{ label }</dt>
      <dd className="min-w-0 text-sm text-ink">{ children }</dd>
    </div>
  )
}

function formatDate ( value: string | null )
{
  if ( !value ) return '—'
  const date = new Date( value )
  return Number.isNaN( date.getTime() ) ? value : date.toLocaleString()
}

export function VendorDetailPage ( { vendorId }: VendorDetailPageProps )
{
  const navigate = useNavigate()
  const [isDeactivateDialogOpen, setDeactivateDialogOpen] = useState( false )
  const vendorQuery = useVendor( vendorId )
  const { error, isError, refetch } = vendorQuery
  const vendor = vendorQuery.data

  useEffect( () =>
  {
    const toastId = `procurement-vendor-detail-error-${vendorId}`

    if ( isError )
    {
      toastApiError(
        error,
        'Vendor details could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view vendors. Ask an administrator for ap:read access.',
        },
        {
          id: toastId,
          action: {
            label: 'Retry',
            onClick: () =>
            {
              void refetch()
            },
          },
        },
      )
    } else
    {
      toast.dismiss( toastId )
    }
  }, [vendorId, error, isError, refetch] )

  return (
    <DashboardShell>
      { vendorQuery.isPending ? (
        <div
          className="flex w-full items-center justify-center gap-2 p-12 text-sm text-muted"
          aria-live="polite"
        >
          <Spinner className="size-4 text-accent" aria-label="Loading vendor" />
          <span>Loading vendor…</span>
        </div>
      ) : !vendor ? (
        <div className="w-full rounded-xl border border-rule bg-card p-8 text-center">
          <p className="text-sm text-muted" role="alert">
            Vendor data is unavailable. Use the retry action in the notification to try again.
          </p>
          <Button asChild variant="pill-ghost" className="mt-4 border border-rule">
            <Link to="/procurement/vendors">View vendors</Link>
          </Button>
        </div>
      ) : (
        <div className="w-full">
          <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-rule pb-6">
            <div>
              <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
                Procurement / Vendors
              </p>
              <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
                { vendor.name }
              </h1>
              <p className="mt-2.5 text-[15px] text-ink-soft">
                Vendor contact and payment information.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={ `inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${vendor.isActive ? 'bg-moss-soft text-moss' : 'bg-paper-2 text-muted'}` }
              >
                { vendor.isActive ? 'Active' : 'Inactive' }
              </span>
              { vendor.isActive ? (
                <>
                  <Button
                    asChild
                    variant="pill-ghost"
                    className="bg-ink text-paper hover:bg-accent"
                  >
                    <Link to="/procurement/vendors/$vendorId/edit" params={ { vendorId: vendor.id } }>
                      Edit vendor
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="pill-ghost"
                    className="border border-rule text-accent-deep"
                    onClick={ () => setDeactivateDialogOpen( true ) }
                  >
                    Deactivate
                  </Button>
                </>
              ) : null }
            </div>
          </header>

          <div className="grid w-full gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
            <Card>
              <CardHeader>
                <h2 className="font-display text-xl font-light">Vendor details</h2>
                <p className="text-sm text-ink-soft">
                  Contact information and purchasing defaults.
                </p>
              </CardHeader>
              <CardContent>
                <dl>
                  <DetailItem label="Vendor name">{ vendor.name }</DetailItem>
                  <DetailItem label="Contact name">{ vendor.contactName || '—' }</DetailItem>
                  <DetailItem label="Contact email">
                    { vendor.contactEmail ? (
                      <a
                        href={ `mailto:${vendor.contactEmail}` }
                        className="underline decoration-transparent underline-offset-4 hover:decoration-current"
                      >
                        { vendor.contactEmail }
                      </a>
                    ) : (
                      '—'
                    ) }
                  </DetailItem>
                  <DetailItem label="Contact phone">{ vendor.contactPhone || '—' }</DetailItem>
                  <DetailItem label="Payment terms">
                    { vendor.paymentTermDays } { vendor.paymentTermDays === 1 ? 'day' : 'days' }
                  </DetailItem>
                  <DetailItem label="Default expense account ID">
                    <span className="font-mono text-xs">
                      { vendor.defaultExpenseAccountId || '—' }
                    </span>
                  </DetailItem>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="font-display text-xl font-light">Record information</h2>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <div>
                  <p className="text-muted">Vendor ID</p>
                  <p className="mt-1 font-mono text-xs break-all text-ink-soft">{ vendor.id }</p>
                </div>
                <div>
                  <p className="text-muted">Created</p>
                  <p className="mt-1 text-ink-soft">{ formatDate( vendor.createdAt ) }</p>
                </div>
                <div>
                  <p className="text-muted">Last updated</p>
                  <p className="mt-1 text-ink-soft">{ formatDate( vendor.updatedAt ) }</p>
                </div>
                <Button asChild variant="pill-ghost" className="mt-2 w-fit border border-rule">
                  <Link to="/procurement/vendors">View all vendors</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
          { vendor.isActive ? (
            <VendorDeactivateDialog
              vendor={ vendor }
              open={ isDeactivateDialogOpen }
              onOpenChange={ setDeactivateDialogOpen }
              onDeactivated={ () =>
              {
                void navigate( { to: '/procurement/vendors' } )
              } }
            />
          ) : null }
        </div>
      ) }
    </DashboardShell>
  )
}
