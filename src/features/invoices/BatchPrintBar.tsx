import { Check, ChevronDown, Download, FileText, Loader2, Printer, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { invoiceDocument } from '@/features/documents/documentBuilders';
import { batchDocumentsPdfBlob, printNote } from '@/features/documents/documentPdf';
import { useDocumentCompany } from '@/features/documents/useDocumentContext';
import { SALES_SIZES, SIZE_LABEL, sizeHint } from '@/features/pdf/paper';
import { downloadBlob, printBlob } from '@/features/pdf/renderPdf';
import { usePrintSetup } from '@/features/pdf/usePrintSetup';
import { cn } from '@/lib/cn';
import type { DocumentModel } from '@/features/documents/documentModel';
import { getCustomerById } from '@/networks/sales/customerNetwork';
import { getInvoiceById } from '@/networks/sales/invoiceNetwork';

/** The most invoices one print takes — a day's run, not the whole ledger. */
export const BATCH_PRINT_LIMIT = 50;

/** Requests in flight at once while the invoices load. */
const PARALLEL = 6;

async function inBatches<T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += PARALLEL) {
    out.push(...(await Promise.all(items.slice(i, i + PARALLEL).map(run))));
  }
  return out;
}

/**
 * The selected invoices printed together — the use for half pages on an
 * ordinary printer: two invoices to a sheet, cut along the line. Full pages
 * and receipts print one after another. The size is the same choice, and the
 * same memory, as on an invoice.
 */
export function BatchPrintBar({ ids, onClear }: { ids: string[]; onClear: () => void }) {
  const company = useDocumentCompany();
  const { setup, choose } = usePrintSetup({ kind: 'Invoice', allowed: SALES_SIZES, salesDocument: true });
  const [busy, setBusy] = useState<'print' | 'download' | null>(null);
  const over = ids.length > BATCH_PRINT_LIMIT;

  const build = async (): Promise<Blob> => {
    const docs = await inBatches(ids, async (id): Promise<DocumentModel | null> => {
      const invoice = await getInvoiceById(id);
      if (!invoice) return null;
      const customer = invoice.customerId
        ? await getCustomerById(invoice.customerId).catch(() => null)
        : null;
      return invoiceDocument(invoice, company, customer?.customer ?? null);
    });
    const found = docs.filter((d): d is DocumentModel => d !== null);
    if (found.length === 0) throw new Error('None of the selected invoices could be loaded.');
    return batchDocumentsPdfBlob(found, setup);
  };

  const run = async (kind: 'print' | 'download') => {
    setBusy(kind);
    try {
      const blob = await build();
      const note = printNote(blob);
      if (note) toast.info(note);
      if (kind === 'print') printBlob(blob);
      else {
        const name = `Invoices-${new Date().toISOString().slice(0, 10)}.pdf`;
        downloadBlob(blob, name);
        toast.success('PDF downloaded', { description: name });
      }
    } catch (e) {
      toast.error('Could not prepare the invoices', {
        description: e instanceof Error ? e.message : 'Please try again.',
      });
    } finally {
      setBusy(null);
    }
  };

  const spinner = <Loader2 className="size-4 animate-spin" aria-hidden="true" />;

  return (
    <div className="flex flex-wrap items-center gap-sm rounded-md bg-surface px-md py-sm shadow-sm">
      <p className="text-label-md text-text-primary">
        {ids.length} selected
        {over && (
          <span className="ml-xs text-body-sm text-danger">· print up to {BATCH_PRINT_LIMIT} at a time</span>
        )}
      </p>
      <div className="ml-auto flex items-center gap-xs">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" disabled={busy !== null} aria-label={`Paper size: ${SIZE_LABEL[setup.size]}`}>
              <FileText className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{SIZE_LABEL[setup.size]}</span>
              <ChevronDown className="hidden size-3.5 sm:inline" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72">
            <DropdownMenuLabel>Paper size</DropdownMenuLabel>
            {SALES_SIZES.map((size) => (
              <DropdownMenuItem
                key={size}
                role="menuitemradio"
                aria-checked={size === setup.size}
                icon={
                  <Check
                    className={cn('text-primary', size === setup.size ? 'visible' : 'invisible')}
                    aria-hidden="true"
                  />
                }
                onSelect={() => choose(size)}
              >
                <span className="flex flex-col">
                  {SIZE_LABEL[size]}
                  <span className="text-caption text-text-tertiary">
                    {size === 'half' && setup.halfPagePaper === 'shared'
                      ? 'Two invoices on one sheet; cut along the line.'
                      : sizeHint(size, setup.halfPagePaper)}
                  </span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="secondary" size="sm" onClick={() => run('download')} disabled={busy !== null || over}>
          {busy === 'download' ? spinner : <Download className="size-4" aria-hidden="true" />}
          <span className="hidden sm:inline">PDF</span>
        </Button>
        <Button size="sm" onClick={() => run('print')} disabled={busy !== null || over}>
          {busy === 'print' ? spinner : <Printer className="size-4" aria-hidden="true" />}
          Print {ids.length === 1 ? 'invoice' : `${ids.length} invoices`}
        </Button>
        <Button variant="text" size="sm" onClick={onClear} disabled={busy !== null} aria-label="Clear selection">
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export default BatchPrintBar;
