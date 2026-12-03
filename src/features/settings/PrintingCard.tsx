import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { toast } from 'sonner';

import { Card, SectionHeader } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  defaultSheetFor,
  HALF_PAGE_LABEL,
  SALES_SIZES,
  SHEET_LABEL,
  SIZE_LABEL,
  sizeHint,
  type HalfPagePaper,
  type PaperSheet,
  type PrintPreferences,
} from '@/features/pdf/paper';
import { printPreferencesKey, useCompanyCountry, useCompanyPrintPreferences } from '@/features/pdf/usePrintSetup';
import { cn } from '@/lib/cn';
import { savePrintPreferences } from '@/networks/settings/printNetwork';
import { selectCompanyId } from '@/store/authSlice';
import { useAppSelector } from '@/store/store';

const SHEETS: readonly PaperSheet[] = ['a4', 'letter'];

/**
 * How the company's documents print: the paper its printer holds, the size
 * invoices, payment receipts and credit memos print at, and where half pages
 * go. Each choice saves as it is made. Anyone printing can still pick another
 * size for one print, and each computer remembers its own last choice.
 */
export function PrintingCard({ className }: { className?: string }) {
  const companyId = useAppSelector(selectCompanyId);
  const queryClient = useQueryClient();
  const { data: prefs, isLoading } = useCompanyPrintPreferences();
  const country = useCompanyCountry();

  const sheet = prefs.sheet ?? defaultSheetFor(country);
  const salesSize = prefs.salesSize ?? 'full';
  const halfPagePaper = prefs.halfPagePaper ?? 'shared';

  const save = useMutation({
    mutationFn: (changes: PrintPreferences) => savePrintPreferences(changes),
    onMutate: (changes) => {
      // Shown at once; put back if the save fails.
      const key = printPreferencesKey(companyId);
      const before = queryClient.getQueryData<PrintPreferences>(key);
      queryClient.setQueryData<PrintPreferences>(key, { ...(before ?? {}), ...changes });
      return { before };
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(printPreferencesKey(companyId), saved);
      toast.success('Printing saved', { description: 'New prints use it on every computer that has not picked its own.' });
    },
    onError: (e: Error, _changes, context) => {
      queryClient.setQueryData(printPreferencesKey(companyId), context?.before);
      toast.error('Could not save printing', { description: e.message });
    },
  });

  return (
    <Card className={cn('p-lg', className)}>
      <SectionHeader title="Printing" />
      <p className="mt-xs text-body-sm text-text-secondary">
        How invoices, payment receipts and credit memos print. Anyone printing can pick another size for one print.
      </p>

      <div className={cn('mt-md divide-y divide-border-light', isLoading && 'opacity-60')}>
        <div className="flex flex-wrap items-center justify-between gap-sm py-md">
          <div>
            <p className="text-label-md text-text-primary">Paper in your printer</p>
            <p className="text-caption text-text-tertiary">Every full and half page is laid out on it.</p>
          </div>
          <SegmentedControl
            label="Paper in your printer"
            value={sheet}
            options={SHEETS.map((s) => ({ value: s, label: SHEET_LABEL[s] }))}
            onChange={(v) => save.mutate({ sheet: v })}
            size="sm"
          />
        </div>

        <fieldset className="py-md">
          <legend className="text-label-md text-text-primary">Invoices and receipts print on</legend>
          <div className="mt-xs divide-y divide-border-light">
            {SALES_SIZES.map((size) => (
              <label key={size} className="flex cursor-pointer items-start gap-sm py-sm">
                <input
                  type="radio"
                  name="sales-size"
                  className="mt-[3px] size-4 accent-header"
                  checked={salesSize === size}
                  onChange={() => save.mutate({ salesSize: size })}
                />
                <span className="flex flex-col">
                  <span className="text-body-sm text-text-primary">{SIZE_LABEL[size]}</span>
                  <span className="text-caption text-text-tertiary">{sizeHint(size, halfPagePaper)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-sm py-md">
          <div>
            <p className="text-label-md text-text-primary">Half pages</p>
            <p className="text-caption text-text-tertiary">
              {halfPagePaper === 'shared'
                ? 'On the top half of your sheet, with a line to cut along. Printed together, two invoices share a sheet.'
                : 'On its own A5 sheet, for printers loaded with A5.'}
            </p>
          </div>
          <SegmentedControl<HalfPagePaper>
            label="Half pages"
            value={halfPagePaper}
            options={[
              { value: 'shared', label: HALF_PAGE_LABEL.shared },
              { value: 'own', label: HALF_PAGE_LABEL.own },
            ]}
            onChange={(v) => save.mutate({ halfPagePaper: v })}
            size="sm"
          />
        </div>
      </div>

      <p className="mt-xs flex items-start gap-xs text-caption text-text-tertiary">
        <Info className="mt-[1px] size-3 shrink-0" />
        Statements and reports always print on a full page. Receipts suit 80 mm and 58 mm receipt printers.
      </p>
    </Card>
  );
}

export default PrintingCard;
