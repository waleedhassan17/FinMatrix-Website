import {
  Check,
  ChevronDown,
  Download,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  Printer,
  Share2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { printNote } from '@/features/documents/documentPdf';
import { FULL_ONLY, SIZE_LABEL, sizeHint, type DocumentSize, type PrintSetup } from '@/features/pdf/paper';
import { downloadBlob, printBlob } from '@/features/pdf/renderPdf';
import { usePrintSetup } from '@/features/pdf/usePrintSetup';
import {
  canShareFiles,
  mailtoUrl,
  pdfFilename,
  shareSubject,
  shareText,
  whatsappUrl,
  type ShareableDocument,
} from '@/features/share/shareDocument';
import { cn } from '@/lib/cn';
import { logManualShare, sendMessage } from '@/networks/messaging/messagingNetwork';
import { messagingKeys, useConnect } from '@/features/messaging/useConnect';
import type { SendableDocType } from '@/models/messaging';

type Busy = 'print' | 'download' | 'share' | null;

export interface DocumentActionsProps {
  /** What the document is — drives the filename, message and recipients. */
  document: ShareableDocument;
  /**
   * Produce the PDF at the size and on the sheet `setup` names. Called lazily
   * and cached against `cacheKey` and the setup.
   */
  getPdf: (setup: PrintSetup) => Promise<Blob>;
  /**
   * The sizes this document can print at. More than one shows a size menu;
   * left out, the document prints full-page on the company's sheet.
   */
  sizes?: readonly DocumentSize[];
  /** Invoices, payment receipts and credit memos follow the company's default sales size. */
  salesDocument?: boolean;
  /** Changes whenever the document does (id + updatedAt), so a stale PDF is never reused. */
  cacheKey: string;
  disabled?: boolean;
  /** Icon-only buttons at every width — for a row in a table. */
  compact?: boolean;
  /**
   * FinMatrix Connect: the document as the server knows it. With Connect on,
   * the WhatsApp item sends it from the server (with the PDF); off, the wa.me
   * hand-off runs as before and is recorded on the document's timeline.
   * Left out, this component behaves exactly as it always has.
   */
  connect?: ConnectTarget;
}

/**
 * Print, Download PDF and Share for any document or report.
 *
 * One PDF feeds all three, so what prints, what downloads and what is shared
 * are the same file. Opening the Share menu starts rendering in the background:
 * the share sheet and new windows must open within the click that asked for
 * them, and a PDF that is already made is what lets them.
 */
export function DocumentActions({
  document: doc,
  getPdf,
  cacheKey,
  disabled,
  compact = false,
  connect,
  sizes = FULL_ONLY,
  salesDocument = false,
}: DocumentActionsProps) {
  const [busy, setBusy] = useState<Busy>(null);
  const cache = useRef<{ key: string; blob: Promise<Blob> } | null>(null);
  const noted = useRef(new WeakSet<Blob>());
  const shareFiles = useMemo(() => canShareFiles(), []);
  const filename = pdfFilename(doc);
  const { setup, choose } = usePrintSetup({ kind: doc.kind, allowed: sizes, salesDocument });
  const setupKey = `${setup.sheet}|${setup.size}|${setup.halfPagePaper}`;

  const pdf = (): Promise<Blob> => {
    const key = `${cacheKey}|${setupKey}`;
    if (!cache.current || cache.current.key !== key) {
      const blob = getPdf(setup);
      cache.current = { key, blob };
      // A failed render must not be cached.
      blob.catch(() => {
        if (cache.current?.blob === blob) cache.current = null;
      });
    }
    return cache.current.blob;
  };

  const run = async (kind: Exclude<Busy, null>, action: (blob: Blob) => void | Promise<void>) => {
    setBusy(kind);
    try {
      const blob = await pdf();
      // Said once per PDF: a half page that did not fit printed full-page.
      const note = printNote(blob);
      if (note && !noted.current.has(blob)) {
        noted.current.add(blob);
        toast.info(note);
      }
      await action(blob);
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      toast.error('Could not prepare the PDF', {
        description: e instanceof Error ? e.message : 'Please try again.',
      });
    } finally {
      setBusy(null);
    }
  };

  const onPrint = () => run('print', (blob) => printBlob(blob));

  const onDownload = () =>
    run('download', (blob) => {
      downloadBlob(blob, filename);
      toast.success('PDF downloaded', { description: filename });
    });

  const onShareFile = () =>
    run('share', async (blob) => {
      const file = new File([blob], filename, { type: 'application/pdf' });
      await navigator.share({ files: [file], title: shareSubject(doc), text: shareText(doc) });
    });

  const onWhatsApp = () => {
    // Opened now, inside the click, so a popup blocker lets it through; pointed
    // at the chat once the PDF is saved.
    const chat = window.open('about:blank', '_blank');
    void run('share', (blob) => {
      downloadBlob(blob, filename);
      const url = whatsappUrl(doc.partyPhone, shareText(doc));
      if (chat) chat.location.replace(url);
      else window.open(url, '_blank', 'noopener');
      toast.success('PDF downloaded', {
        description: 'Attach it in the WhatsApp chat — the message is already written.',
      });
    }).then(() => {
      if (chat && chat.location.href === 'about:blank') chat.close();
    });
  };

  const onEmail = () =>
    run('share', (blob) => {
      downloadBlob(blob, filename);
      window.location.href = mailtoUrl(doc.partyEmail, shareSubject(doc), shareText(doc));
      toast.success('PDF downloaded', {
        description: 'Attach it to the email draft that just opened.',
      });
    });

  const spinner = <Loader2 className="size-4 animate-spin" aria-hidden="true" />;
  const buttonClass = compact ? 'px-sm' : 'px-sm sm:px-md';
  // Compact hides the text outright: each button already carries its
  // aria-label, and an sr-only span is absolutely positioned, so inside a
  // scrolling table it escapes the scroll box and widens the page.
  const labelClass = compact ? 'hidden' : 'hidden sm:inline';

  return (
    <div className="flex items-center gap-xs">
      {sizes.length > 1 && !compact && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="sm"
              disabled={disabled || busy !== null}
              aria-label={`Paper size: ${SIZE_LABEL[setup.size]}`}
              className={buttonClass}
            >
              <FileText className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{SIZE_LABEL[setup.size]}</span>
              <ChevronDown className="hidden size-3.5 sm:inline" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-72">
            <DropdownMenuLabel>Paper size</DropdownMenuLabel>
            {sizes.map((size) => (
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
                  <span className="text-caption text-text-tertiary">{sizeHint(size, setup.halfPagePaper)}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <Button
        variant="secondary"
        size="sm"
        onClick={onPrint}
        disabled={disabled || busy !== null}
        aria-label="Print"
        title={compact ? 'Print' : undefined}
        className={buttonClass}
      >
        {busy === 'print' ? spinner : <Printer className="size-4" aria-hidden="true" />}
        <span className={labelClass}>Print</span>
      </Button>

      <Button
        variant="secondary"
        size="sm"
        onClick={onDownload}
        disabled={disabled || busy !== null}
        aria-label="Download PDF"
        title={compact ? 'Download PDF' : undefined}
        className={buttonClass}
      >
        {busy === 'download' ? spinner : <Download className="size-4" aria-hidden="true" />}
        <span className={labelClass}>PDF</span>
      </Button>

      <DropdownMenu
        onOpenChange={(open) => {
          // Warm the cache so the share sheet opens inside the click.
          if (open && !disabled) pdf().catch(() => undefined);
        }}
      >
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled || busy !== null}
            aria-label="Share"
            title={compact ? 'Share' : undefined}
            className={buttonClass}
          >
            {busy === 'share' ? spinner : <Share2 className="size-4" aria-hidden="true" />}
            <span className={labelClass}>Share</span>
            <ChevronDown className={cn('size-3.5', compact ? 'hidden' : 'hidden sm:inline')} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-60">
          <DropdownMenuLabel>Share {doc.kind.toLowerCase()}</DropdownMenuLabel>
          {shareFiles && (
            <>
              <DropdownMenuItem icon={<Share2 aria-hidden="true" />} onSelect={onShareFile}>
                Share PDF…
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {connect ? (
            <ConnectWhatsAppItem target={connect} partyPhone={doc.partyPhone} onHandOff={onWhatsApp} />
          ) : (
            <DropdownMenuItem icon={<MessageCircle aria-hidden="true" />} onSelect={onWhatsApp}>
              <span className="flex flex-col">
                WhatsApp
                {doc.partyPhone && (
                  <span className="text-caption text-text-tertiary">{doc.partyPhone}</span>
                )}
              </span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem icon={<Mail aria-hidden="true" />} onSelect={onEmail}>
            <span className="flex min-w-0 flex-col">
              Email
              {doc.partyEmail && (
                <span className="truncate text-caption text-text-tertiary">{doc.partyEmail}</span>
              )}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** What FinMatrix Connect needs to send or log this document. */
export interface ConnectTarget {
  docType: SendableDocType;
  docId: string;
  event?: string;
}

/**
 * The WhatsApp menu item when the page passes `connect`. Kept a separate
 * component so its hooks (session, queries) run only for pages that opt in.
 */
function ConnectWhatsAppItem({
  target,
  partyPhone,
  onHandOff,
}: {
  target: ConnectTarget;
  partyPhone?: string;
  onHandOff: () => void;
}) {
  const { enabled, featureOn } = useConnect();
  const queryClient = useQueryClient();
  const send = useMutation({
    mutationFn: () => sendMessage(target),
    onSuccess: (r) => {
      if (r.status === 'queued' || r.status === 'sending' || r.status === 'sent') {
        toast.success('Queued', { description: 'WhatsApp sends it with the PDF in a few seconds.' });
      } else {
        toast.info('Not sent', { description: r.skipReason ?? 'WhatsApp did not take it.' });
      }
      void queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
    onError: (e: Error) => toast.error('Could not send', { description: e.message }),
  });

  if (enabled) {
    return (
      <DropdownMenuItem icon={<MessageCircle aria-hidden="true" />} onSelect={() => send.mutate()}>
        <span className="flex flex-col">
          Send on WhatsApp
          <span className="text-caption text-text-tertiary">From your business number, with the PDF</span>
        </span>
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenuItem
      icon={<MessageCircle aria-hidden="true" />}
      onSelect={() => {
        onHandOff();
        if (featureOn && partyPhone) {
          void logManualShare({ ...target, toPhone: partyPhone })
            .then(() => queryClient.invalidateQueries({ queryKey: messagingKeys.all }))
            .catch(() => undefined);
        }
      }}
    >
      <span className="flex flex-col">
        WhatsApp
        {partyPhone && <span className="text-caption text-text-tertiary">{partyPhone}</span>}
      </span>
    </DropdownMenuItem>
  );
}

export default DocumentActions;
