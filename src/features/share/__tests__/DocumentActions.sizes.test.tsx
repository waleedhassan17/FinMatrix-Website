// @vitest-environment jsdom

// ═══════════════════════════════════════════════════════
// DocumentActions' paper size menu
// ═══════════════════════════════════════════════════════
// A document that can print at more than one size shows a menu of exactly
// those sizes; the choice is remembered (usePrintSetup) and the PDF is made at
// it. A document with one size shows no menu.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DocumentSize, PrintSetup } from '@/features/pdf/paper';

const state: { size: DocumentSize; chosen: DocumentSize[] } = { size: 'full', chosen: [] };
vi.mock('@/features/pdf/usePrintSetup', () => ({
  usePrintSetup: () => ({
    setup: { sheet: 'a4', size: state.size, halfPagePaper: 'shared' },
    choose: (s: DocumentSize) => state.chosen.push(s),
  }),
}));
vi.mock('@/features/messaging/useConnect', () => ({
  useConnect: () => ({ enabled: false, featureOn: false }),
  messagingKeys: { all: ['messaging'] },
}));
vi.mock('@/features/pdf/renderPdf', () => ({ downloadBlob: vi.fn(), printBlob: vi.fn() }));

import { SALES_SIZES, SHEET_SIZES } from '@/features/pdf/paper';
import { printBlob } from '@/features/pdf/renderPdf';
import { DocumentActions } from '@/features/share/DocumentActions';

const doc = { kind: 'Invoice', number: 'INV-1', partyName: 'Ali Traders', companyName: 'Warehouse Co' };

const renderActions = (props: { sizes?: readonly DocumentSize[]; getPdf?: (s: PrintSetup) => Promise<Blob> }) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DocumentActions
        document={doc}
        getPdf={props.getPdf ?? (() => Promise.resolve(new Blob(['%PDF'], { type: 'application/pdf' })))}
        cacheKey="k"
        sizes={props.sizes}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  state.size = 'full';
  state.chosen = [];
});

describe('DocumentActions paper size', () => {
  it('offers every size on an invoice, and remembers the one picked', async () => {
    renderActions({ sizes: SALES_SIZES });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Paper size: Full page/ }));
    const items = await screen.findAllByRole('menuitemradio');
    expect(items.map((i) => i.textContent)).toEqual([
      expect.stringContaining('Full page'),
      expect.stringContaining('Half page'),
      expect.stringContaining('Receipt · 80 mm'),
      expect.stringContaining('Receipt · 58 mm'),
    ]);
    await user.click(screen.getByRole('menuitemradio', { name: /Receipt · 80 mm/ }));
    expect(state.chosen).toEqual(['receipt80']);
  });

  it('offers no receipt on a document a receipt does not suit', async () => {
    renderActions({ sizes: SHEET_SIZES });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Paper size/ }));
    expect((await screen.findAllByRole('menuitemradio')).map((i) => i.textContent)).toEqual([
      expect.stringContaining('Full page'),
      expect.stringContaining('Half page'),
    ]);
  });

  it('shows no menu where there is only a full page', () => {
    renderActions({});
    expect(screen.queryByRole('button', { name: /Paper size/ })).toBeNull();
  });

  it('makes the PDF at the size in force', async () => {
    state.size = 'half';
    const getPdf = vi.fn(() => Promise.resolve(new Blob(['%PDF'], { type: 'application/pdf' })));
    renderActions({ sizes: SALES_SIZES, getPdf });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Print' }));
    await waitFor(() => expect(printBlob).toHaveBeenCalled());
    expect(getPdf).toHaveBeenCalledWith({ sheet: 'a4', size: 'half', halfPagePaper: 'shared' });
  });
});
