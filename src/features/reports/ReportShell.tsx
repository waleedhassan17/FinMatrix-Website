import { Printer, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { generatedStamp, reportPdfBlob } from '@/features/documents/documentPdf';
import { useDocumentCompany } from '@/features/documents/useDocumentContext';
import type { ReportSection } from '@/features/reports/reportPdfTable';
import { DocumentActions } from '@/features/share/DocumentActions';
import { cn } from '@/lib/cn';

export interface ReportPdfOptions {
  /** "Jan 1, 2026 – Sep 13, 2026" or "As of Sep 13, 2026". */
  periodLabel: string;
  basis?: string;
  /** "Compared with December 31, 2025", when a comparison is on screen. */
  comparisonLabel?: string | null;
  /** Changes whenever the figures or the controls do, so a stale PDF is never reused. */
  cacheKey: string;
  /** The report's tables, from the same rows the screen draws. */
  build: () => ReportSection[];
}

export interface ReportShellProps {
  title: string;
  subtitle?: string;
  /** Beside the title: a record's badge — an item's stock status. */
  status?: ReactNode;
  /** Left of the title: what the report is about, at a glance — an item's photo. */
  leading?: ReactNode;
  /**
   * Short facts under the title, separated by dots — "As of 24 Sep 2026",
   * "Accrual basis". Where a report states its terms, instead of a paragraph.
   */
  meta?: ReactNode[];
  /** The period controls — `PeriodPicker`, `AsOfPicker`, or nothing. */
  controls?: ReactNode;
  /** Extra controls beside the export actions, e.g. a comparison toggle. */
  actions?: ReactNode;
  /**
   * A parent to go back to, for a report that drills out of another — an item's
   * history under Inventory Valuation. None by default: a report is a top-level
   * destination, opened from the sidebar like Invoices or Customers.
   */
  back?: { to: string; label: string } | null;

  /**
   * Called for Download CSV. Omit to hide the button. Returns the saved file's
   * name (what `downloadCsv` returns), which the confirmation shows; nothing
   * when there was nothing to save.
   */
  onExportCsv?: () => string | undefined;
  /** Disable export while there is nothing to export. */
  canExport?: boolean;
  /** Print, PDF and Share. Without it the page falls back to the browser's print. */
  pdf?: ReportPdfOptions;

  /** True only on the very first load, when there is nothing to show yet. */
  isLoading: boolean;
  /** True on a refetch, while previous figures are still on screen. */
  isRefetching?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  /** Whether any data has arrived. Drives the empty state. */
  hasData: boolean;
  empty?: ReactNode;

  children: ReactNode;
}

/**
 * The frame every report sits in, and the state machine behind it.
 *
 * Two behaviours here are deliberate departures from the app, and both are about
 * not lying to the reader:
 *
 *   REFETCHING KEEPS THE OLD FIGURES, DIMMED. The app renders
 *   `{report && !isLoading && …}`, so changing a date blanks the whole statement
 *   to a spinner and throws away the scroll position. Dimming says "these are the
 *   previous figures, new ones are coming" — which is true — and the reader keeps
 *   their place.
 *
 *   AN ERROR REPLACES THE STATEMENT, it does not sit above it. The app's error
 *   block is not exclusive with its data block, so a failed refresh shows a red
 *   banner above figures that are silently out of date, with nothing to say which
 *   period they belong to. Stale accounting figures presented as current are worse
 *   than no figures.
 *
 * Print, PDF and Share produce the statement on company letterhead from the same
 * rows the page draws — not a screenshot of the screen with its controls.
 */
export function ReportShell({
  title,
  subtitle,
  status,
  leading,
  meta,
  controls,
  actions,
  back,
  onExportCsv,
  canExport = true,
  pdf,
  isLoading,
  isRefetching = false,
  error,
  onRetry,
  hasData,
  empty,
  children,
}: ReportShellProps) {
  const company = useDocumentCompany();
  const backLink = back ?? undefined;

  // Confirmed the way the PDF download is (DocumentActions): QA found the PDF
  // button acknowledged every download and the CSV button none.
  const exportCsv = () => {
    if (!onExportCsv) return;
    try {
      const filename = onExportCsv();
      if (filename) toast.success('CSV downloaded', { description: filename });
    } catch (e) {
      toast.error('Could not prepare the CSV', {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        className="print:hidden"
        back={backLink}
        title={title}
        status={status}
        leading={leading}
        description={subtitle}
        meta={meta}
        actions={
          <>
            {actions}
            {onExportCsv && (
              <Button
                variant="secondary"
                size="sm"
                onClick={exportCsv}
                // Held during a refetch like the PDF: the rows on screen are the
                // previous period's until the new ones arrive.
                disabled={!canExport || !hasData || isRefetching}
              >
                <Table2 className="size-4" />
                CSV
              </Button>
            )}
            {pdf ? (
              <DocumentActions
                document={{ kind: title, period: pdf.periodLabel, companyName: company.name }}
                getPdf={(setup) =>
                  reportPdfBlob({
                    title,
                    periodLabel: pdf.periodLabel,
                    basis: pdf.basis,
                    company,
                    // The header block: what the statement is and when this
                    // copy was produced, the same facts the CSV opens with.
                    meta: [
                      { label: 'Period', value: pdf.periodLabel },
                      ...(pdf.basis ? [{ label: 'Basis', value: pdf.basis }] : []),
                      ...(pdf.comparisonLabel
                        ? [{ label: 'Comparison', value: pdf.comparisonLabel.replace(/^Compared with /, '') }]
                        : []),
                      { label: 'Generated', value: generatedStamp() },
                    ],
                    sections: pdf.build(),
                  }, setup)
                }
                cacheKey={[title, pdf.cacheKey, company.name, company.logo].join('|')}
                disabled={!hasData || isRefetching}
              />
            ) : (
              <Button variant="secondary" size="sm" onClick={() => window.print()} disabled={!hasData}>
                <Printer className="size-4" />
                Print
              </Button>
            )}
          </>
        }
      />

      {controls && <div className="print:hidden">{controls}</div>}

      {isLoading && (
        // The page's shape while the first figures load — a strip of headline
        // figures over a statement — so nothing jumps when they land.
        <div role="status" aria-label="Loading the report" className="flex flex-col gap-lg">
          <Card className="grid grid-cols-2 gap-px overflow-hidden lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-xs bg-surface px-lg py-md">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-sm p-lg">
            <Skeleton className="h-5 w-48" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-lg">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </Card>
        </div>
      )}

      {!isLoading && error && (
        <Card className="p-xl">
          <p className="text-label-lg text-text-primary">
            This report could not be loaded
          </p>
          <p className="mt-xxs text-body-sm text-text-secondary">
            {error.message}
          </p>
          {onRetry && (
            <Button variant="secondary" className="mt-lg" onClick={onRetry}>
              Try again
            </Button>
          )}
        </Card>
      )}

      {!isLoading && !error && !hasData && (
        <Card className="p-xl text-center">
          {empty ?? (
            <>
              <p className="text-label-lg text-text-primary">Nothing to report</p>
              <p className="mt-xxs text-body-sm text-text-secondary">
                There are no figures for this period yet.
              </p>
            </>
          )}
        </Card>
      )}

      {!isLoading && !error && hasData && (
        <div
          className={cn(
            'transition-opacity duration-200 ease-out motion-reduce:transition-none',
            // Dimmed, not replaced. `aria-busy` tells a screen reader the same
            // thing the opacity tells everyone else. The dim waits 150ms
            // before it starts: most refetches land inside that, and a page
            // that flickers grey on every click reads as broken, not busy.
            // Leaving the state has no delay, so new figures appear at once.
            isRefetching ? 'pointer-events-none opacity-60 delay-150' : 'opacity-100',
          )}
          aria-busy={isRefetching}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default ReportShell;
