import { zodResolver } from '@hookform/resolvers/zod';
import { WhatsappContactFields } from '@/features/messaging/WhatsappContactFields';
import { emptyWhatsappFields, whatsappFieldError, whatsappFieldsFrom, whatsappPayload, type WhatsappFieldsState } from '@/features/messaging/whatsappFields';
import { useConnect } from '@/features/messaging/useConnect';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { BackButton, CancelButton } from '@/components/layout/BackLink';
import { useLeaveForm } from '@/features/shell/navHistory';
import { Button } from '@/components/ui/Button';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Switch, Textarea } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { customerSchema, type CustomerSchema } from '@/features/customers/customerSchema';
import {
  createCustomer,
  getCustomerById,
  getNextCustomerCode,
  updateCustomer,
} from '@/networks/sales/customerNetwork';
import { ApiError } from '@/networks/network/apiHelpers';
import {
  EMPTY_CUSTOMER_FORM,
  PAYMENT_TERMS_OPTIONS,
  type PaymentTerms,
} from '@/models/customer';
import {
  customerToFormData,
  formDataToCustomerPayload,
} from '@/serializers/customerSerializer';
import { currencyLabel } from '@/utils/currency';

export default function CustomerFormPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const isEditing = Boolean(customerId);
  const leave = useLeaveForm();
  const queryClient = useQueryClient();

  // Fetch by id rather than reading from the list cache. The app hydrates its
  // edit form from the already-loaded list, which renders a blank form when
  // someone opens /customers/:id/edit directly.
  const { data: detail, isLoading } = useQuery({
    queryKey: ['customers', customerId],
    queryFn: () => getCustomerById(customerId!),
    enabled: isEditing,
  });

  // The ID a new customer will get if the field is left empty. A suggestion:
  // someone else may save first, and the server assigns at save time.
  const nextCode = useQuery({
    queryKey: ['customers', 'next-code'],
    queryFn: getNextCustomerCode,
    enabled: !isEditing,
    staleTime: 0,
  });

  const form = useForm<CustomerSchema>({
    resolver: zodResolver(customerSchema),
    defaultValues: EMPTY_CUSTOMER_FORM,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    if (detail?.customer) reset(customerToFormData(detail.customer));
  }, [detail, reset]);

  const sameAsBilling = watch('sameAsBilling');

  // FinMatrix Connect: WhatsApp number, consent and language (when the plan has
  // it), beside the form; seeded once the customer loads, sent with the save.
  const { featureOn: whatsappOn } = useConnect();
  const [whatsapp, setWhatsapp] = useState<WhatsappFieldsState>(emptyWhatsappFields);
  const [whatsappSeededFor, setWhatsappSeededFor] = useState<string | null>(null);
  if (detail?.customer && whatsappSeededFor !== detail.customer.id) {
    setWhatsappSeededFor(detail.customer.id);
    setWhatsapp(whatsappFieldsFrom(detail.customer));
  }
  const phoneValue = watch('phone') ?? '';

  const save = useMutation({
    mutationFn: (values: CustomerSchema) => {
      const base = formDataToCustomerPayload({
        ...values,
        paymentTerms: values.paymentTerms as PaymentTerms,
      });
      const payload = whatsappOn ? { ...base, ...whatsappPayload(whatsapp) } : base;
      return isEditing
        ? updateCustomer(customerId!, payload)
        : createCustomer(payload);
    },
    onSuccess: (customer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success(isEditing ? 'Customer updated' : 'Customer created', {
        description: `${customer.name} has been saved.`,
      });
      leave(`/customers/${customer.id}`);
    },
    onError: (e: Error) => {
      // A taken or malformed ID belongs on its field, where it can be fixed.
      if (e instanceof ApiError && /CUSTOMER_CODE/.test(e.code ?? '')) {
        setError('code', { message: e.message });
        return;
      }
      toast.error('Could not save customer', { description: e.message });
    },
  });

  if (isEditing && isLoading) {
    return <p className="text-body-sm text-text-secondary">Loading customer…</p>;
  }

  return (
    <form
      onSubmit={handleSubmit((v) => {
        const whatsappError = whatsappOn ? whatsappFieldError(whatsapp, phoneValue) : null;
        if (whatsappError) {
          toast.error('WhatsApp number', { description: whatsappError });
          return;
        }
        save.mutate(v);
      })}
      className="mx-auto flex max-w-3xl flex-col gap-lg"
    >
      <div className="flex items-center gap-sm">
        <BackButton fallback={{ to: isEditing ? `/customers/${customerId}` : '/customers', label: 'Back' }} />
      </div>

      <div>
        <h1 className="text-h2 text-text-primary">
          {isEditing ? 'Edit customer' : 'New customer'}
        </h1>
        <p className="text-body-sm text-text-secondary">Customer profile</p>
      </div>

      {/* ── Basic information ───────────────────────────────────────── */}
      <Card className="p-lg">
        <SectionHeader title="Basic information" />
        <div className="mt-md grid gap-md sm:grid-cols-2">
          <Input
            label="Customer ID"
            placeholder={isEditing ? undefined : nextCode.data ? `${nextCode.data} (next)` : 'Next in the series'}
            hint={
              isEditing
                ? 'Searchable everywhere. Must stay unique.'
                : 'Leave empty for the next ID, or type your own (e.g. a Peachtree ID).'
            }
            autoCapitalize="characters"
            maxLength={20}
            error={errors.code?.message}
            {...register('code')}
          />
          <Input label="Name *" error={errors.name?.message} {...register('name')} />
          <Input label="Company" error={errors.company?.message} {...register('company')} />
          <Input
            label="Email *"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          {whatsappOn && (
            <WhatsappContactFields party="customer" phone={phoneValue} state={whatsapp} onChange={setWhatsapp} />
          )}
          <Input
            label="Contact person"
            error={errors.contactPerson?.message}
            {...register('contactPerson')}
          />
          <Input
            label="Tax ID"
            placeholder="Tax registration number"
            error={errors.taxId?.message}
            containerClassName="sm:col-span-2"
            {...register('taxId')}
          />
        </div>
      </Card>

      {/* ── Billing address ─────────────────────────────────────────── */}
      <Card className="p-lg">
        <SectionHeader title="Billing address" />
        <div className="mt-md grid gap-md sm:grid-cols-2">
          <Input
            label="Street *"
            error={errors.billingStreet?.message}
            containerClassName="sm:col-span-2"
            {...register('billingStreet')}
          />
          <Input
            label="City *"
            error={errors.billingCity?.message}
            {...register('billingCity')}
          />
          <Input label="State / province" {...register('billingState')} />
          <Input label="Zip code" {...register('billingZipCode')} />
          <Input label="Country" placeholder="Pakistan" {...register('billingCountry')} />
        </div>
      </Card>

      {/* ── Shipping address ────────────────────────────────────────── */}
      <Card className="p-lg">
        <SectionHeader title="Shipping address" />
        <div className="mt-md">
          <Controller
            control={control}
            name="sameAsBilling"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked);
                  // Copy billing across when switching on, matching the app's
                  // toggleSameAsBilling. Without this the payload would carry
                  // whatever stale shipping values were typed earlier.
                  if (checked) {
                    const v = getValues();
                    setValue('shippingStreet', v.billingStreet);
                    setValue('shippingCity', v.billingCity);
                    setValue('shippingState', v.billingState);
                    setValue('shippingZipCode', v.billingZipCode);
                    setValue('shippingCountry', v.billingCountry);
                  }
                }}
                label="Same as billing address"
              />
            )}
          />
        </div>

        {!sameAsBilling && (
          <div className="mt-md grid gap-md sm:grid-cols-2">
            <Input
              label="Street *"
              error={errors.shippingStreet?.message}
              containerClassName="sm:col-span-2"
              {...register('shippingStreet')}
            />
            <Input
              label="City *"
              error={errors.shippingCity?.message}
              {...register('shippingCity')}
            />
            <Input label="State / province" {...register('shippingState')} />
            <Input label="Zip code" {...register('shippingZipCode')} />
            <Input
              label="Country"
              placeholder="Pakistan"
              {...register('shippingCountry')}
            />
          </div>
        )}
      </Card>

      {/* ── Credit & terms ──────────────────────────────────────────── */}
      <Card className="p-lg">
        <SectionHeader title="Credit & terms" />
        <div className="mt-md grid gap-md sm:grid-cols-2">
          <Input
            label={`Credit limit (${currencyLabel()})`}
            placeholder="0.00"
            hint="0 means no limit. Past the limit a shipment or invoice needs an advance or the owner's approval."
            inputMode="decimal"
            error={errors.creditLimit?.message}
            {...register('creditLimit')}
          />
          <Controller
            control={control}
            name="paymentTerms"
            render={({ field }) => (
              <Select
                label="Payment terms *"
                value={field.value}
                onChange={field.onChange}
                options={PAYMENT_TERMS_OPTIONS}
                placeholder="Select payment terms…"
                error={errors.paymentTerms?.message}
              />
            )}
          />
        </div>
      </Card>

      {/* ── Notes ───────────────────────────────────────────────────── */}
      <Card className="p-lg">
        <SectionHeader title="Notes" />
        <div className="mt-md">
          <Textarea placeholder="Anything worth remembering…" {...register('notes')} />
        </div>
      </Card>

      <div className="flex justify-end gap-sm pb-xl">
        <CancelButton fallback={isEditing ? `/customers/${customerId}` : '/customers'} />
        {/* customer.manage is 'direct' for both roles, so there is no
            approval affordance in this module — the label never changes. */}
        <Button type="submit" disabled={isSubmitting || save.isPending}>
          {save.isPending ? 'Saving…' : 'Save customer'}
        </Button>
      </div>
    </form>
  );
}
