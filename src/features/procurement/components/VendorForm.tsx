import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { Check, Plus } from '@/components/ui/hugeicons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useCreateVendor, useUpdateVendor } from '@/src/features/procurement/api/vendors'
import type { VendorResponse } from '@/src/features/procurement/types/vendors'
import { toastApiError } from '@/src/lib/api-error'

const vendorSchema = z.object( {
  name: z.string().trim().min( 1, 'Vendor name is required.' ),
  contactName: z.string(),
  contactEmail: z.email( 'Enter a valid email address.' ).trim().or( z.literal( '' ) ),
  contactPhone: z.string(),
  paymentTermDays: z
    .number( { error: 'Payment terms must be a whole number of days.' } )
    .int( 'Payment terms must be a whole number of days.' )
    .min( 0, 'Payment terms cannot be negative.' ),
  defaultExpenseAccountId: z
    .string()
    .trim()
    .refine(
      ( value ) => !value || z.uuid().safeParse( value ).success,
      'Enter a valid expense account ID.',
    ),
} )

type VendorFormProps = Readonly<{
  vendor?: VendorResponse
  onSaved: ( vendor: VendorResponse ) => void
  onCancel: () => void
}>

const fieldClass = 'gap-1.5 text-xs font-medium text-(--ink-soft)'

export function VendorForm ( { vendor, onSaved, onCancel }: VendorFormProps )
{
  const createMutation = useCreateVendor()
  const updateMutation = useUpdateVendor()
  const mutation = vendor ? updateMutation : createMutation
  const isPending = mutation.isPending

  const form = useForm( {
    defaultValues: {
      name: vendor?.name ?? '',
      contactName: vendor?.contactName ?? '',
      contactEmail: vendor?.contactEmail ?? '',
      contactPhone: vendor?.contactPhone ?? '',
      paymentTermDays: vendor?.paymentTermDays ?? 30,
      defaultExpenseAccountId: vendor?.defaultExpenseAccountId ?? '',
    },
    validators: { onSubmit: vendorSchema },
    onSubmit: ( { value } ) =>
    {
      const body = {
        name: value.name.trim(),
        contactName: value.contactName.trim() || null,
        contactEmail: value.contactEmail.trim() || null,
        contactPhone: value.contactPhone.trim() || null,
        paymentTermDays: value.paymentTermDays,
        defaultExpenseAccountId: value.defaultExpenseAccountId.trim() || null,
      }

      const handleSuccess = ( savedVendor: VendorResponse ) =>
      {
        toast.success( vendor ? 'Vendor updated' : 'Vendor created', {
          description: vendor
            ? `${savedVendor.name} has been saved.`
            : `${savedVendor.name} is ready to use.`,
        } )
        onSaved( savedVendor )
      }
      const handleError = ( error: unknown ) =>
        toastApiError(
          error,
          `The vendor could not be ${vendor ? 'updated' : 'created'}. Check your connection and try again.`,
          {
            403: `You do not have permission to ${vendor ? 'update' : 'create'} vendors. Ask an administrator for ap:create access.`,
          },
        )

      if ( vendor )
      {
        updateMutation.mutate(
          { id: vendor.id, body },
          { onSuccess: handleSuccess, onError: handleError },
        )
      } else
      {
        createMutation.mutate( body, { onSuccess: handleSuccess, onError: handleError } )
      }
    },
  } )

  return (
    <form
      onSubmit={ ( event ) =>
      {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      } }
      className="grid gap-5"
    >
      <Card>
        <CardHeader>
          <CardTitle>{ vendor ? 'Vendor details' : 'Vendor information' }</CardTitle>
          <CardDescription>
            Add the vendor contact and payment information used by procurement workflows.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <form.Field name="name">
              { ( field ) =>
              {
                const isInvalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={ isInvalid } className={ fieldClass }>
                    <FieldLabel htmlFor="vendor-name">
                      Vendor name <span className="text-accent">*</span>
                    </FieldLabel>
                    <Input
                      id="vendor-name"
                      name={ field.name }
                      value={ field.state.value }
                      onBlur={ field.handleBlur }
                      onChange={ ( event ) => field.handleChange( event.target.value ) }
                      aria-invalid={ isInvalid }
                      required
                      disabled={ isPending }
                      autoComplete="organization"
                    />
                    { isInvalid ? <FieldError errors={ field.state.meta.errors } /> : null }
                  </Field>
                )
              } }
            </form.Field>
            <form.Field name="contactName">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-contact-name">Contact name</FieldLabel>
                  <Input
                    id="vendor-contact-name"
                    name={ field.name }
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    disabled={ isPending }
                    autoComplete="name"
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="contactEmail">
              { ( field ) =>
              {
                const isInvalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={ isInvalid } className={ fieldClass }>
                    <FieldLabel htmlFor="vendor-contact-email">Contact email</FieldLabel>
                    <Input
                      id="vendor-contact-email"
                      name={ field.name }
                      type="email"
                      value={ field.state.value }
                      onBlur={ field.handleBlur }
                      onChange={ ( event ) => field.handleChange( event.target.value ) }
                      aria-invalid={ isInvalid }
                      disabled={ isPending }
                      autoComplete="email"
                    />
                    { isInvalid ? <FieldError errors={ field.state.meta.errors } /> : null }
                  </Field>
                )
              } }
            </form.Field>
            <form.Field name="contactPhone">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-contact-phone">Contact phone</FieldLabel>
                  <Input
                    id="vendor-contact-phone"
                    name={ field.name }
                    type="tel"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    disabled={ isPending }
                    autoComplete="tel"
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="paymentTermDays">
              { ( field ) =>
              {
                const isInvalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={ isInvalid } className={ fieldClass }>
                    <FieldLabel htmlFor="vendor-payment-terms">Payment terms (days)</FieldLabel>
                    <Input
                      id="vendor-payment-terms"
                      name={ field.name }
                      type="number"
                      min="0"
                      step="1"
                      value={ field.state.value }
                      onBlur={ field.handleBlur }
                      onChange={ ( event ) =>
                        field.handleChange(
                          event.target.value === '' ? Number.NaN : Number( event.target.value ),
                        )
                      }
                      aria-invalid={ isInvalid }
                      disabled={ isPending }
                    />
                    { isInvalid ? (
                      <FieldError errors={ field.state.meta.errors } />
                    ) : (
                      <FieldDescription>Use 0 for payment due immediately.</FieldDescription>
                    ) }
                  </Field>
                )
              } }
            </form.Field>
            <form.Field name="defaultExpenseAccountId">
              { ( field ) =>
              {
                const isInvalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={ isInvalid } className={ fieldClass }>
                    <FieldLabel htmlFor="vendor-expense-account">
                      Default expense account ID
                    </FieldLabel>
                    <Input
                      id="vendor-expense-account"
                      name={ field.name }
                      value={ field.state.value }
                      onBlur={ field.handleBlur }
                      onChange={ ( event ) => field.handleChange( event.target.value ) }
                      aria-invalid={ isInvalid }
                      disabled={ isPending }
                      className="font-mono"
                    />
                    { isInvalid ? (
                      <FieldError errors={ field.state.meta.errors } />
                    ) : (
                      <FieldDescription>
                        Optional. Enter the account UUID used as the default for purchase orders.
                      </FieldDescription>
                    ) }
                  </Field>
                )
              } }
            </form.Field>
          </FieldGroup>
          { vendor ? (
            <p className="mt-4 text-xs text-muted">
              The current API keeps existing optional values when their fields are left blank.
            </p>
          ) : null }
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="pill-ghost"
          className="border border-rule"
          onClick={ onCancel }
          disabled={ isPending }
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="pill-ghost"
          className="bg-ink text-paper hover:bg-accent"
          disabled={ isPending }
        >
          { isPending ? (
            <Spinner
              className="size-4 text-current"
              aria-label={ vendor ? 'Saving vendor' : 'Creating vendor' }
            />
          ) : vendor ? (
            <Check size={ 15 } aria-hidden="true" />
          ) : (
            <Plus size={ 15 } aria-hidden="true" />
          ) }
          { isPending
            ? vendor
              ? 'Saving…'
              : 'Creating…'
            : vendor
              ? 'Save changes'
              : 'Create vendor' }
        </Button>
      </div>
    </form>
  )
}
