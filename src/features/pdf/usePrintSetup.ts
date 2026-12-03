import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import {
  resolvePrintSetup,
  type DocumentSize,
  type PrintPreferences,
  type PrintSetup,
} from '@/features/pdf/paper';
import { getCompanyProfile } from '@/networks/settings/settingsNetwork';
import { getPrintPreferences } from '@/networks/settings/printNetwork';
import { selectCompanyId } from '@/store/authSlice';
import { useAppSelector } from '@/store/store';

export const printPreferencesKey = (companyId: string | null) => ['settings', companyId, 'print'] as const;

/** The company's print preferences. Empty while loading or unreadable — the defaults apply. */
export function useCompanyPrintPreferences(): { data: PrintPreferences; isLoading: boolean } {
  const companyId = useAppSelector(selectCompanyId);
  const { data, isLoading } = useQuery({
    queryKey: printPreferencesKey(companyId),
    queryFn: getPrintPreferences,
    enabled: !!companyId,
    staleTime: 5 * 60_000,
    retry: false,
  });
  return { data: data ?? {}, isLoading };
}

/** The company's country, for the sheet its printers hold (Letter in the US, A4 elsewhere). */
export function useCompanyCountry(): string | null {
  const companyId = useAppSelector(selectCompanyId);
  // The same query as the letterhead (useDocumentCompany), so no second request.
  const { data } = useQuery({
    queryKey: ['companies', companyId, 'profile'],
    queryFn: () => getCompanyProfile(companyId!),
    enabled: !!companyId,
    staleTime: 5 * 60_000,
    retry: false,
  });
  return data?.address.country || null;
}

// ─── This device's choice ───────────────────────────────
// A counter PC may have a receipt printer and the office an A4 one, so each
// device remembers its own last size per kind of document.

const deviceKey = (companyId: string | null, kind: string) =>
  `finmatrix.print.${companyId ?? 'none'}.${kind.trim().toLowerCase()}`;

const readDeviceSize = (companyId: string | null, kind: string): DocumentSize | null => {
  try {
    return (window.localStorage.getItem(deviceKey(companyId, kind)) as DocumentSize | null) ?? null;
  } catch {
    return null; // storage blocked: the company default applies
  }
};

const writeDeviceSize = (companyId: string | null, kind: string, size: DocumentSize): void => {
  try {
    window.localStorage.setItem(deviceKey(companyId, kind), size);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
};

/**
 * How a document of `kind` prints here: this device's last size for it, else
 * the company's sales default (invoices, receipts, credit memos), else full
 * page — on the company's sheet. `choose` changes and remembers the size.
 */
export function usePrintSetup({
  kind,
  allowed,
  salesDocument = false,
}: {
  kind: string;
  allowed: readonly DocumentSize[];
  salesDocument?: boolean;
}): { setup: PrintSetup; choose: (size: DocumentSize) => void } {
  const companyId = useAppSelector(selectCompanyId);
  const { data: company } = useCompanyPrintPreferences();
  const country = useCompanyCountry();
  const [device, setDevice] = useState(() => readDeviceSize(companyId, kind));

  const setup = useMemo(
    () => resolvePrintSetup({ allowed, device, company, salesDocument, country }),
    [allowed, device, company, salesDocument, country],
  );
  const choose = useCallback(
    (size: DocumentSize) => {
      writeDeviceSize(companyId, kind, size);
      setDevice(size);
    },
    [companyId, kind],
  );
  return { setup, choose };
}
