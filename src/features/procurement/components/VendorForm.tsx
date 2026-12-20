import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { Check, Plus } from '@/components/ui/hugeicons'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import
  {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { useAccounts } from '@/src/features/finance/api/accounts'
import { useCurrencies } from '@/src/features/finance/api/currencies'
import { useCreateVendor, useUpdateVendor } from '@/src/features/procurement/api/vendors'
import type {
  CreateVendorRequest,
  VendorPaymentMethod,
  VendorResponse,
  VendorStatus,
} from '@/src/features/procurement/types/vendors'
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error'

const vendorSchema = z.object( {
  name: z.string().trim().min( 1, 'Vendor name is required.' ),
  contactName: z.string().max( 255, 'Contact name must be 255 characters or fewer.' ),
  contactEmail: z
    .string()
    .trim()
    .refine(
      ( value ) => !value || z.email().safeParse( value ).success,
      'Enter a valid email address.',
    ),
  contactPhone: z.string().max( 64, 'Contact phone must be 64 characters or fewer.' ),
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
  status: z.enum( ['ACTIVE', 'INACTIVE', 'BLOCKED'] ),
  currencyId: z.string(),
  taxId: z.string().max( 64, 'Tax ID must be 64 characters or fewer.' ),
  billingStreet: z.string().max( 255, 'Billing street must be 255 characters or fewer.' ),
  billingCity: z.string().max( 128, 'Billing city must be 128 characters or fewer.' ),
  billingCountry: z.string().max( 128, 'Billing country must be 128 characters or fewer.' ),
  billingPostalCode: z.string().max( 32, 'Postal code must be 32 characters or fewer.' ),
  paymentMethod: z.enum( ['BANK_TRANSFER', 'CHECK', 'CARD'] ).or( z.literal( '' ) ),
  bankName: z.string().max( 128, 'Bank name must be 128 characters or fewer.' ),
  bankAccountName: z.string().max( 255, 'Bank account name must be 255 characters or fewer.' ),
  bankAccountNumber: z.string().max( 64, 'Bank account number must be 64 characters or fewer.' ),
  bankIban: z.string().max( 34, 'IBAN must be 34 characters or fewer.' ),
  bankSwiftBic: z.string().max( 11, 'SWIFT/BIC must be 11 characters or fewer.' ),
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
  const currenciesQuery = useCurrencies()
  const accountsQuery = useAccounts()
  const currencies = currenciesQuery.data ?? []
  const accounts = accountsQuery.data ?? []
  const activeExpenseAccounts = accounts.filter(
    ( account ) => account.isActive && account.type === 'EXPENSE',
  )
  const selectableExpenseAccounts = accounts.filter(
    ( account ) =>
      ( account.isActive && account.type === 'EXPENSE' ) ||
      account.id === vendor?.defaultExpenseAccountId,
  )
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
      status: vendor?.status ?? ( 'ACTIVE' satisfies VendorStatus ),
      currencyId: vendor?.currencyId ?? '',
      taxId: vendor?.taxId ?? '',
      billingStreet: vendor?.billingStreet ?? '',
      billingCity: vendor?.billingCity ?? '',
      billingCountry: vendor?.billingCountry ?? '',
      billingPostalCode: vendor?.billingPostalCode ?? '',
      paymentMethod: vendor?.paymentMethod ?? ( '' satisfies VendorPaymentMethod | '' ),
      bankName: vendor?.bankName ?? '',
      bankAccountName: vendor?.bankAccountName ?? '',
      bankAccountNumber: vendor?.bankAccountNumber ?? '',
      bankIban: vendor?.bankIban ?? '',
      bankSwiftBic: vendor?.bankSwiftBic ?? '',
    },
    validators: { onSubmit: vendorSchema },
    onSubmit: ( { value } ) =>
    {
      const body: CreateVendorRequest = {
        name: value.name.trim(),
        contactName: value.contactName.trim() || null,
        contactEmail: value.contactEmail.trim() || null,
        contactPhone: value.contactPhone.trim() || null,
        paymentTermDays: value.paymentTermDays,
        defaultExpenseAccountId: value.defaultExpenseAccountId.trim() || null,
        status: value.status,
        currencyId: value.currencyId || null,
        taxId: value.taxId.trim() || null,
        billingStreet: value.billingStreet.trim() || null,
        billingCity: value.billingCity.trim() || null,
        billingCountry: value.billingCountry.trim() || null,
        billingPostalCode: value.billingPostalCode.trim() || null,
        paymentMethod: value.paymentMethod ? ( value.paymentMethod as VendorPaymentMethod ) : null,
        bankName: value.bankName.trim() || null,
        bankAccountName: value.bankAccountName.trim() || null,
        bankAccountNumber: value.bankAccountNumber.trim() || null,
        bankIban: value.bankIban.trim() || null,
        bankSwiftBic: value.bankSwiftBic.trim() || null,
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
            Add vendor identity, contact, payment terms, and account defaults.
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
                      Vendor name <span className="text-(--accent)">*</span>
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
            <form.Field name="status">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-status">Status</FieldLabel>
                  <Select
                    value={ field.state.value }
                    onValueChange={ ( value ) => field.handleChange( value as VendorStatus ) }
                    disabled={ isPending }
                  >
                    <SelectTrigger id="vendor-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                      <SelectItem value="BLOCKED">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              ) }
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
            <form.Field name="currencyId">
              { ( field ) =>
              {
                const isInvalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={ isInvalid } className={ fieldClass }>
                    <FieldLabel htmlFor="vendor-currency">Currency</FieldLabel>
                    <Select
                      value={ field.state.value || '__none__' }
                      onValueChange={ ( value ) =>
                        field.handleChange( value === '__none__' ? '' : value )
                      }
                      disabled={ isPending || currenciesQuery.isPending || currenciesQuery.isError }
                    >
                      <SelectTrigger
                        id="vendor-currency"
                        aria-invalid={ isInvalid }
                        disabled={ isPending || currenciesQuery.isPending || currenciesQuery.isError }
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">No currency</SelectItem>
                        { currencies.map( ( currency ) => (
                          <SelectItem key={ currency.id } value={ currency.id }>
                            { currency.symbol } { currency.code } · { currency.name }
                          </SelectItem>
                        ) ) }
                      </SelectContent>
                    </Select>
                    { isInvalid ? (
                      <FieldError errors={ field.state.meta.errors } />
                    ) : currenciesQuery.isError ? (
                      <div className="flex items-center justify-between gap-2">
                        <FieldDescription role="alert" className="text-(--accent-deep)">
                          Currency options could not be loaded.
                        </FieldDescription>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={ () => void currenciesQuery.refetch() }
                          disabled={ isPending }
                        >
                          Retry
                        </Button>
                      </div>
                    ) : currenciesQuery.isPending ? (
                      <FieldDescription>Loading currencies…</FieldDescription>
                    ) : currencies.length === 0 ? (
                      <FieldDescription>No currencies are available.</FieldDescription>
                    ) : (
                      <FieldDescription>
                        Optional. Choose the currency used for this vendor.
                      </FieldDescription>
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
                      Default expense account
                    </FieldLabel>
                    <Select
                      name={ field.name }
                      value={ field.state.value || 'none' }
                      onValueChange={ ( value ) =>
                      {
                        field.handleChange( value === 'none' ? '' : value )
                      } }
                      disabled={ isPending || accountsQuery.isError || accountsQuery.isPending }
                    >
                      <SelectTrigger
                        id="vendor-expense-account"
                        aria-invalid={ isInvalid }
                        onBlur={ field.handleBlur }
                      >
                        <SelectValue placeholder="Select an expense account" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No default account</SelectItem>
                        { selectableExpenseAccounts.map( ( account ) => (
                          <SelectItem
                            key={ account.id }
                            value={ account.id }
                            disabled={ !account.isActive || account.type !== 'EXPENSE' }
                          >
                            { account.code } — { account.name }
                            { !account.isActive ? ' (inactive)' : account.type !== 'EXPENSE' ? ` (${account.type})` : '' }
                          </SelectItem>
                        ) ) }
                      </SelectContent>
                    </Select>
                    { isInvalid ? (
                      <FieldError errors={ field.state.meta.errors } />
                    ) : accountsQuery.isError ? (
                      <div className="flex items-center gap-2">
                        <FieldDescription>
                          { getApiErrorMessage(
                            accountsQuery.error,
                            'Failed to load expense accounts.',
                          ) }
                        </FieldDescription>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={ () => void accountsQuery.refetch() }
                          disabled={ isPending }
                        >
                          Retry
                        </Button>
                      </div>
                    ) : accountsQuery.isPending ? (
                      <FieldDescription>Loading expense accounts…</FieldDescription>
                    ) : activeExpenseAccounts.length === 0 ? (
                      <FieldDescription>
                        No active expense accounts are available. Add one in Finance first.
                      </FieldDescription>
                    ) : (
                      <FieldDescription>
                        Optional. Used as the default account for this vendor’s purchase orders.
                      </FieldDescription>
                    ) }
                  </Field>
                )
              } }
            </form.Field>
            <form.Field name="taxId">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-tax-id">Tax ID</FieldLabel>
                  <Input
                    id="vendor-tax-id"
                    name={ field.name }
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 64 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Billing address</CardTitle>
          <CardDescription>Optional address details used for vendor billing.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <form.Field name="billingStreet">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-billing-street">Street</FieldLabel>
                  <Input
                    id="vendor-billing-street"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 255 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="billingCity">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-billing-city">City</FieldLabel>
                  <Input
                    id="vendor-billing-city"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 128 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="billingCountry">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-billing-country">Country</FieldLabel>
                  <Input
                    id="vendor-billing-country"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 128 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="billingPostalCode">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-billing-postal-code">Postal code</FieldLabel>
                  <Input
                    id="vendor-billing-postal-code"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 32 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment and bank details</CardTitle>
          <CardDescription>Optional settlement instructions for this vendor.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <form.Field name="paymentMethod">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-payment-method">Payment method</FieldLabel>
                  <Select
                    value={ field.state.value || '__none__' }
                    onValueChange={ ( value ) =>
                      field.handleChange( value === '__none__' ? '' : ( value as VendorPaymentMethod ) )
                    }
                    disabled={ isPending }
                  >
                    <SelectTrigger id="vendor-payment-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Not specified</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Bank transfer</SelectItem>
                      <SelectItem value="CHECK">Check</SelectItem>
                      <SelectItem value="CARD">Card</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              ) }
            </form.Field>
            <form.Field name="bankName">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-bank-name">Bank name</FieldLabel>
                  <Input
                    id="vendor-bank-name"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 128 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="bankAccountName">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-bank-account-name">Bank account name</FieldLabel>
                  <Input
                    id="vendor-bank-account-name"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 255 }
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="bankAccountNumber">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-bank-account-number">Bank account number</FieldLabel>
                  <Input
                    id="vendor-bank-account-number"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 64 }
                    autoComplete="off"
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="bankIban">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-bank-iban">IBAN</FieldLabel>
                  <Input
                    id="vendor-bank-iban"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 34 }
                    autoComplete="off"
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
            <form.Field name="bankSwiftBic">
              { ( field ) => (
                <Field className={ fieldClass }>
                  <FieldLabel htmlFor="vendor-bank-swift">SWIFT / BIC</FieldLabel>
                  <Input
                    id="vendor-bank-swift"
                    value={ field.state.value }
                    onBlur={ field.handleBlur }
                    onChange={ ( event ) => field.handleChange( event.target.value ) }
                    maxLength={ 11 }
                    autoComplete="off"
                    disabled={ isPending }
                  />
                </Field>
              ) }
            </form.Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="pill-ghost"
          className="border border-(--rule)"
          onClick={ onCancel }
          disabled={ isPending }
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="pill-ghost"
          className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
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
