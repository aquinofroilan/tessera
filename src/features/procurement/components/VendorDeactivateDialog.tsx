import { toast } from 'sonner'
import { Trash2 } from '@/components/ui/hugeicons'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { useDeactivateVendor } from '@/src/features/procurement/api/vendors'
import type { VendorResponse } from '@/src/features/procurement/types/vendors'
import { toastApiError } from '@/src/lib/api-error'

type VendorDeactivateDialogProps = Readonly<{
  vendor: VendorResponse
  open: boolean
  onOpenChange: ( open: boolean ) => void
  onDeactivated: () => void
}>

export function VendorDeactivateDialog ( {
  vendor,
  open,
  onOpenChange,
  onDeactivated,
}: VendorDeactivateDialogProps )
{
  const mutation = useDeactivateVendor()

  const deactivate = () =>
  {
    mutation.mutate( vendor.id, {
      onSuccess: ( deactivatedVendor ) =>
      {
        toast.success( 'Vendor deactivated', {
          description: `${deactivatedVendor.name} is no longer available for new workflows.`,
        } )
        onOpenChange( false )
        onDeactivated()
      },
      onError: ( error ) =>
        toastApiError(
          error,
          'The vendor could not be deactivated. Check your connection and try again.',
          {
            403: 'You do not have permission to deactivate vendors. Ask an administrator for ap:create access.',
          },
        ),
    } )
  }

  return (
    <Dialog
      open={ open }
      onOpenChange={ ( nextOpen ) =>
      {
        if ( !nextOpen && !mutation.isPending ) onOpenChange( false )
      } }
    >
      <DialogContent className="top-[20%]">
        <div className="grid gap-1.5 pr-7">
          <DialogTitle className="font-display text-2xl font-normal">
            Deactivate vendor?
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-ink">{ vendor.name }</span> will be marked inactive
            and will no longer be available for new procurement workflows. Existing references will
            remain available.
          </DialogDescription>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="pill-ghost"
            className="border border-rule"
            onClick={ () => onOpenChange( false ) }
            disabled={ mutation.isPending }
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="pill-ghost"
            className="bg-accent text-paper hover:bg-accent-deep"
            onClick={ deactivate }
            disabled={ mutation.isPending }
          >
            { mutation.isPending ? (
              <Spinner className="size-4 text-current" aria-label="Deactivating vendor" />
            ) : (
              <Trash2 size={ 15 } aria-hidden="true" />
            ) }
            { mutation.isPending ? 'Deactivating…' : 'Deactivate vendor' }
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
