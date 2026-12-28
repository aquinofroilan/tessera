import { Link } from '@tanstack/react-router';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { PackagePlus } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { TaxGroupSelector } from '@/src/features/inventory/components/TaxGroupSelector';
import { useProductCategories } from '@/src/features/inventory/api/productCategories';
import { useCreateProduct } from '@/src/features/inventory/api/products';
import { toastApiError } from '@/src/lib/api-error';

const productSchema = z.object({
  sku: z.string().trim().min(1, 'SKU is required').max(64, 'SKU must be 64 characters or fewer'),
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required')
    .max(255, 'Name must be 255 characters or fewer'),
  description: z.string().max(2000, 'Description must be 2,000 characters or fewer'),
  categoryId: z
    .string()
    .refine(
      (value) => !value || z.uuid().safeParse(value).success,
      'Choose a valid product category',
    ),
  imageUrl: z
    .string()
    .max(2048, 'Image URL must be 2,048 characters or fewer')
    .refine((value) => !value.trim() || URL.canParse(value.trim()), 'Enter a valid URL'),
  listPrice: z
    .string()
    .trim()
    .min(1, 'List price is required')
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) >= 0,
      'Enter a number that is zero or greater',
    ),
  priceCurrency: z.string(),
  taxGroupId: z
    .string()
    .refine(
      (value) => !value.trim() || z.uuid().safeParse(value.trim()).success,
      'Choose a valid tax group',
    ),
  isLotTracked: z.boolean(),
  isSerialized: z.boolean(),
  hasExpiry: z.boolean(),
});

type ProductFormValues = z.infer<typeof productSchema>;

const defaultValues: ProductFormValues = {
  sku: '',
  name: '',
  description: '',
  categoryId: '',
  imageUrl: '',
  listPrice: '',
  priceCurrency: 'USD',
  taxGroupId: '',
  isLotTracked: false,
  isSerialized: false,
  hasExpiry: false,
};

export function ProductCreateForm({ trigger }: Readonly<{ trigger: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const formId = useId();
  const mutation = useCreateProduct();
  const categoriesQuery = useProductCategories();

  useEffect(() => {
    const toastId = 'product-create-categories-error';

    if (categoriesQuery.isError) {
      toastApiError(
        categoriesQuery.error,
        'Product categories could not be loaded. Check your connection and try again.',
        { 403: 'You do not have permission to view product categories.' },
        {
          id: toastId,
          action: {
            label: 'Retry',
            onClick: () => {
              void categoriesQuery.refetch();
            },
          },
        },
      );
    } else {
      toast.dismiss(toastId);
    }
  }, [categoriesQuery.error, categoriesQuery.isError, categoriesQuery.refetch]);

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: productSchema,
    },
    onSubmit: ({ value }) => {
      if (mutation.isPending) return;
      mutation.mutate(
        {
          sku: value.sku.trim(),
          name: value.name.trim(),
          description: value.description.trim() || undefined,
          categoryId: value.categoryId || undefined,
          imageUrl: value.imageUrl.trim() || undefined,
          listPrice: Number(value.listPrice),
          priceCurrency: value.priceCurrency.trim() || undefined,
          taxGroupId: value.taxGroupId.trim() || null,
          isLotTracked: value.isLotTracked,
          isSerialized: value.isSerialized,
          hasExpiry: value.hasExpiry,
        },
        {
          onSuccess: (product) => {
            toast.success('Product created', {
              description: `${product.name} (${product.sku}) is ready in your inventory.`,
            });
            close();
          },
          onError: (error) =>
            toastApiError(
              error,
              'The product could not be created. Check your connection and try again.',
              {
                403: 'You do not have permission to create inventory products. Ask an administrator for inventory:write access.',
              },
            ),
        },
      );
    },
  });

  const trackingOptions = [
    {
      name: 'isLotTracked' as const,
      label: 'Track lots',
      description: 'Group stock by production or receipt lot.',
    },
    {
      name: 'isSerialized' as const,
      label: 'Track serial numbers',
      description: 'Identify each unit with a unique serial number.',
    },
    {
      name: 'hasExpiry' as const,
      label: 'Track expiry dates',
      description: 'Record expiration dates for this product.',
    },
  ];

  function close() {
    form.reset();
    setOpen(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (mutation.isPending) return;
        if (nextOpen) setOpen(true);
        else close();
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 sm:max-w-2xl"
        showCloseButton={!mutation.isPending}
      >
        <SheetHeader>
          <SheetTitle>Add a product</SheetTitle>
          <SheetDescription>
            Create a product record for inventory, sales, and purchasing.
          </SheetDescription>
        </SheetHeader>
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
          className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 py-5"
        >
          <Card>
            <CardHeader>
              <CardEyebrow>Product identity</CardEyebrow>
              <CardTitle>Basic information</CardTitle>
              <CardDescription>Give this product a unique SKU and a clear name.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 sm:grid-cols-2">
                <form.Field name="sku">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          SKU <span className="text-(--accent)">*</span>
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={isInvalid}
                          placeholder="WIDGET-001"
                          maxLength={64}
                          disabled={mutation.isPending}
                        />
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="name">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Product name <span className="text-(--accent)">*</span>
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={isInvalid}
                          placeholder="Standard Widget"
                          maxLength={255}
                          disabled={mutation.isPending}
                        />
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="categoryId">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>Category</FieldLabel>
                        <Select
                          value={field.state.value || undefined}
                          onValueChange={(value) =>
                            field.handleChange(value === '__none__' ? '' : (value ?? ''))
                          }
                          disabled={
                            mutation.isPending ||
                            categoriesQuery.isPending ||
                            categoriesQuery.isError
                          }
                        >
                          <SelectTrigger
                            id={field.name}
                            aria-label="Product category"
                            aria-invalid={isInvalid}
                          >
                            <SelectValue
                              placeholder={
                                categoriesQuery.isPending
                                  ? 'Loading categories…'
                                  : 'Select a category'
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">No category</SelectItem>
                            {categoriesQuery.data?.map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {categoriesQuery.isError ? (
                          <FieldDescription>
                            Categories are unavailable. Use the notification to retry.
                          </FieldDescription>
                        ) : null}
                        {!categoriesQuery.isPending &&
                        !categoriesQuery.isError &&
                        !categoriesQuery.data?.length ? (
                          <FieldDescription>
                            No categories yet.{' '}
                            <Link
                              className="underline underline-offset-2"
                              to="/inventory/settings/product-categories"
                            >
                              Manage categories
                            </Link>
                          </FieldDescription>
                        ) : null}
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="imageUrl">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>Image URL</FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={isInvalid}
                          type="url"
                          placeholder="https://example.com/widget.png"
                          maxLength={2048}
                          disabled={mutation.isPending}
                        />
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="description">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid} className="sm:col-span-2">
                        <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                        <Textarea
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={isInvalid}
                          className="min-h-28 resize-y rounded-[10px] border-(--rule) bg-(--card) px-3.5 py-3 text-sm placeholder:text-(--muted-2) focus-visible:border-(--ink) focus-visible:ring-(--ink)/10"
                          placeholder="Describe what this product is used for."
                          maxLength={2000}
                          disabled={mutation.isPending}
                        />
                        <p className="text-right font-mono text-[10px] text-(--muted)">
                          {field.state.value.length} / 2,000
                        </p>
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardEyebrow>Pricing &amp; tax</CardEyebrow>
              <CardTitle>How you sell it</CardTitle>
              <CardDescription>
                Set the list price and optional tax group for this product.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 sm:grid-cols-2">
                <form.Field name="listPrice">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          List price <span className="text-(--accent)">*</span>
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={isInvalid}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          placeholder="0.00"
                          disabled={mutation.isPending}
                        />
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
                <form.Field name="priceCurrency">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>Price currency</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        placeholder="USD"
                        disabled={mutation.isPending}
                      />
                    </Field>
                  )}
                </form.Field>
                <form.Field name="taxGroupId">
                  {(field) => {
                    const isInvalid = field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid} className="sm:col-span-2">
                        <FieldLabel htmlFor={field.name}>Tax group</FieldLabel>
                        <TaxGroupSelector
                          id={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onValueChange={field.handleChange}
                          invalid={isInvalid}
                          disabled={mutation.isPending}
                        />
                        {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                      </Field>
                    );
                  }}
                </form.Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardEyebrow>Inventory tracking</CardEyebrow>
              <CardTitle>Tracking options</CardTitle>
              <CardDescription>
                Turn on the inventory details this product requires. All are off by default.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup data-slot="checkbox-group" className="grid gap-3 sm:grid-cols-3">
                {trackingOptions.map((option) => (
                  <form.Field key={option.name} name={option.name}>
                    {(field) => {
                      const isInvalid = field.state.meta.errors.length > 0;
                      return (
                        <Field
                          orientation="horizontal"
                          data-invalid={isInvalid}
                          className={`items-start rounded-xl border border-(--rule) bg-(--paper) p-3.5 transition-colors hover:border-(--muted-2) has-[:disabled]:cursor-not-allowed ${field.state.value ? 'border-(--moss) bg-(--moss-soft)/45' : ''}`}
                        >
                          <Checkbox
                            id={field.name}
                            name={field.name}
                            checked={field.state.value}
                            onBlur={field.handleBlur}
                            onCheckedChange={(checked) => field.handleChange(checked === true)}
                            aria-invalid={isInvalid}
                            disabled={mutation.isPending}
                            className="mt-0.5"
                          />
                          <div className="grid gap-1">
                            <FieldLabel htmlFor={field.name} className="font-medium">
                              {option.label}
                            </FieldLabel>
                            <FieldDescription className="text-xs leading-relaxed text-(--muted)">
                              {option.description}
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </div>
                        </Field>
                      );
                    }}
                  </form.Field>
                ))}
              </FieldGroup>
            </CardContent>
          </Card>
        </form>
        <SheetFooter>
          <Button
            type="button"
            onClick={close}
            disabled={mutation.isPending}
            variant="pill-ghost"
            className="text-(--ink-soft) hover:bg-(--paper-2)"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="pill-ghost"
            form={formId}
            className="bg-(--ink) text-(--paper) hover:bg-(--accent)"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Spinner className="size-4 text-current" aria-label="Creating product" />
            ) : (
              <PackagePlus size={16} aria-hidden="true" />
            )}
            {mutation.isPending ? 'Creating…' : 'Create product'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
