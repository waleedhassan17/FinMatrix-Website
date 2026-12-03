import { Document, Image, Page, Text, View } from '@react-pdf/renderer';
import { createContext, useContext, type ReactNode } from 'react';

import type { DocCompany, DocParty, DocStamp, DocTotal } from '@/features/documents/documentModel';
import { sheetLayout, type SheetLayout } from '@/features/pdf/paper';
import { pdfColor, pdfSize, pdfStyles as s, pdfWeight } from '@/features/pdf/pdfTheme';
import { formatMoney } from '@/utils/money';

/** A logo @react-pdf can embed: PNG or JPEG, as a data URI or an https URL. */
export const embeddableLogo = (logo: string | null | undefined): string | null => {
  if (!logo) return null;
  if (/^data:image\/(png|jpe?g);base64,/i.test(logo)) return logo;
  if (/^https:\/\/.+\.(png|jpe?g)(\?.*)?$/i.test(logo)) return logo;
  return null;
};

/**
 * A half sheet keeps the full sheet's width — the same columns fit — and
 * tightens the vertical spacing, so a short document fits half a page. The
 * parts below read it from here rather than through every template's props.
 */
const CompactContext = createContext(false);

/** A gap: its full-page value, or the tighter one on a half sheet. */
const useGap = () => {
  const compact = useContext(CompactContext);
  return (full: number, half: number) => (compact ? half : full);
};

const initials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'FM';

export function PdfFile({
  title,
  author,
  children,
}: {
  title: string;
  author: string;
  children: ReactNode;
}) {
  return (
    <Document title={title} author={author} creator="FinMatrix" producer="FinMatrix">
      {children}
    </Document>
  );
}

/**
 * One sheet — A4 or Letter, full or half — with the brand rule, letterhead,
 * the content, a status stamp, and a footer that repeats on every page with
 * "Page x of y".
 */
export function PdfSheet({
  company,
  kind,
  number,
  subtitle,
  stamp,
  generatedAt,
  layout = sheetLayout(),
  children,
}: {
  company: DocCompany;
  kind: string;
  number?: string;
  subtitle?: string;
  stamp?: DocStamp | null;
  generatedAt: string;
  layout?: SheetLayout;
  children: ReactNode;
}) {
  const { compact } = layout;
  const gap = (full: number, half: number) => (compact ? half : full);
  const logoSize = gap(46, 34);
  const logo = embeddableLogo(company.logo);
  const stampColor =
    stamp?.tone === 'success' ? pdfColor.success : stamp?.tone === 'danger' ? pdfColor.danger : pdfColor.faint;

  return (
    <Page size={layout.page} style={[s.page, compact ? { paddingTop: 26, paddingBottom: 40 } : {}]} wrap>
      <View fixed style={s.topBar} />

      {stamp && (
        <View
          fixed
          style={{
            position: 'absolute',
            top: Math.round(layout.page[1] * 0.392),
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: pdfSize.stamp,
              fontWeight: pdfWeight.bold,
              color: stampColor,
              opacity: 0.1,
              letterSpacing: 6,
              transform: 'rotate(-24deg)',
              textTransform: 'uppercase',
            }}
          >
            {stamp.label}
          </Text>
        </View>
      )}

      {/* Letterhead */}
      <View style={[s.spaceBetween, { marginBottom: gap(18, 10), alignItems: 'flex-start' }]}>
        <View style={[s.row, { maxWidth: 300, alignItems: 'flex-start' }]}>
          {logo ? (
            <Image src={logo} style={{ width: logoSize, height: logoSize, objectFit: 'contain', marginRight: 10 }} />
          ) : (
            <View
              style={{
                width: logoSize - 4,
                height: logoSize - 4,
                borderRadius: 6,
                backgroundColor: pdfColor.brand,
                marginRight: 10,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: pdfColor.paper, fontSize: pdfSize.subheading, fontWeight: pdfWeight.bold }}>
                {initials(company.name)}
              </Text>
            </View>
          )}
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: pdfSize.heading, fontWeight: pdfWeight.bold, lineHeight: 1.25, marginBottom: 2 }}>
              {company.name}
            </Text>
            {company.addressLines.map((line) => (
              <Text key={line} style={[s.small, s.muted]}>
                {line}
              </Text>
            ))}
            {company.contactLines.map((line) => (
              <Text key={line} style={[s.small, s.muted]}>
                {line}
              </Text>
            ))}
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', maxWidth: 220 }}>
          <Text
            style={{
              fontSize: pdfSize.title,
              fontWeight: pdfWeight.bold,
              color: pdfColor.brand,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
              textAlign: 'right',
              lineHeight: 1.2,
              marginBottom: 3,
            }}
          >
            {kind}
          </Text>
          {number ? (
            <Text style={{ fontSize: pdfSize.subheading, fontWeight: pdfWeight.medium, marginTop: 2 }}>
              {number}
            </Text>
          ) : null}
          {subtitle ? <Text style={[s.small, s.muted, { marginTop: 2, textAlign: 'right' }]}>{subtitle}</Text> : null}
        </View>
      </View>

      <View style={[s.rule, { marginBottom: gap(16, 9) }]} />

      <CompactContext.Provider value={compact}>{children}</CompactContext.Provider>

      <View fixed style={[s.footer, compact ? { bottom: 14 } : {}]}>
        <Text>
          {company.name} · Generated with FinMatrix · {generatedAt}
        </Text>
        <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

/** Who the document is for, beside its reference fields. */
export function PdfPartyAndMeta({
  party,
  meta,
}: {
  party?: DocParty | null;
  meta: { label: string; value: string }[];
}) {
  const gap = useGap();
  return (
    <View style={[s.spaceBetween, { marginBottom: gap(18, 9), alignItems: 'flex-start' }]}>
      <View style={{ maxWidth: 280 }}>
        {party ? (
          <>
            <Text style={s.overline}>{party.label}</Text>
            <Text style={{ fontSize: pdfSize.subheading, fontWeight: pdfWeight.bold, marginTop: 3 }}>
              {party.name || '—'}
            </Text>
            {party.lines.map((line) => (
              <Text key={line} style={[s.small, s.muted]}>
                {line}
              </Text>
            ))}
          </>
        ) : null}
      </View>
      {meta.length > 0 && (
        <View
          style={{
            minWidth: 190,
            borderWidth: 0.6,
            borderColor: pdfColor.ruleLight,
            borderRadius: 4,
            paddingVertical: 6,
            paddingHorizontal: 9,
          }}
        >
          {meta.map((m) => (
            <View key={m.label} style={[s.spaceBetween, { paddingVertical: 1.5 }]}>
              <Text style={[s.small, s.muted, { marginRight: 14 }]}>{m.label}</Text>
              <Text style={[s.small, s.medium]}>{m.value}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export interface PdfColumn {
  header: string;
  /** Relative width. */
  flex: number;
  align?: 'left' | 'right';
  /** Draws each row's `image` instead of text. Its cell text is ignored. */
  image?: boolean;
}

export interface PdfTableRow {
  cells: string[];
  /** A second, smaller line under the first cell. */
  sub?: string;
  bold?: boolean;
  /** A subtotal: ruled above, bold. */
  total?: boolean;
  /** The bottom line: tinted band under a heavy rule. */
  grand?: boolean;
  /** A section heading inside the table, in the brand colour. */
  heading?: boolean;
  /** How far the first cell is indented, in levels. */
  depth?: number;
  /** The picture for an `image` column: a PNG/JPEG data URI. */
  image?: string;
}

/** Item photos on document lines: small, square, cropped to fill. */
const ROW_IMAGE_SIZE = 30;

/**
 * A ruled table with a tinted header and zebra rows; a row never splits across
 * pages. Statements use the heading, subtotal and bottom-line rows so they read
 * the way an accountant lays one out.
 */
export function PdfTable({
  columns,
  rows,
  emphasis,
}: {
  columns: PdfColumn[];
  rows: PdfTableRow[];
  emphasis?: boolean;
}) {
  const gap = useGap();
  let zebra = 0;
  // The first column that holds text: where the sub-line and the indent go,
  // so a leading photo column does not take them.
  const textCol = Math.max(0, columns.findIndex((c) => !c.image));
  return (
    <View style={{ marginBottom: gap(14, 8) }}>
      {/* `fixed` inside the table's own View: react-pdf repeats a fixed child
          on every page its parent breaks across, so a statement that runs to a
          second page keeps its column headings — and only this table's pages
          get them, not the whole document. */}
      <View
        fixed
        style={[
          s.row,
          {
            backgroundColor: pdfColor.brandTint,
            borderRadius: 3,
            paddingVertical: 5,
            paddingHorizontal: 6,
          },
        ]}
      >
        {columns.map((c, ci) => (
          <Text
            key={ci}
            style={[
              s.overline,
              { flex: c.flex, textAlign: c.align ?? 'left', color: pdfColor.brand, paddingHorizontal: 2 },
            ]}
          >
            {c.header}
          </Text>
        ))}
      </View>
      {rows.map((row, i) => {
        const plain = !row.total && !row.grand && !row.heading;
        const band = plain && zebra++ % 2 === 1;
        const strong = row.bold || row.total || row.grand || row.heading;
        return (
          <View
            key={i}
            wrap={false}
            style={[
              s.row,
              {
                paddingVertical: row.grand ? gap(6, 4) : emphasis ? gap(5, 3) : gap(4, 2.5),
                paddingHorizontal: 6,
                backgroundColor: row.grand ? pdfColor.brandTint : band ? pdfColor.band : pdfColor.paper,
                borderBottomWidth: plain ? 0.5 : 0,
                borderBottomColor: pdfColor.ruleLight,
                borderTopWidth: row.grand ? 1.2 : row.total ? 0.8 : 0,
                borderTopColor: row.grand ? pdfColor.ink : pdfColor.rule,
                marginTop: row.heading && i > 0 ? 6 : row.grand ? 3 : 0,
              },
            ]}
          >
            {row.cells.map((cell, ci) => {
              const col = columns[ci];
              if (col?.image) {
                return (
                  <View key={ci} style={{ flex: col.flex, paddingHorizontal: 2 }}>
                    {row.image ? (
                      <Image
                        src={row.image}
                        style={{ width: ROW_IMAGE_SIZE, height: ROW_IMAGE_SIZE, objectFit: 'cover', borderRadius: 2 }}
                      />
                    ) : null}
                  </View>
                );
              }
              return (
                <View
                  key={ci}
                  style={{
                    flex: col?.flex ?? 1,
                    paddingRight: 2,
                    paddingLeft: ci === textCol ? 2 + (row.depth ?? 0) * 10 : 2,
                  }}
                >
                  <Text
                    style={{
                      textAlign: col?.align ?? 'left',
                      fontWeight: strong ? pdfWeight.bold : pdfWeight.regular,
                      color: row.heading ? pdfColor.brand : pdfColor.ink,
                    }}
                  >
                    {cell}
                  </Text>
                  {ci === textCol && row.sub ? <Text style={[s.small, s.faint]}>{row.sub}</Text> : null}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

/** The totals block, right-aligned. */
export function PdfTotals({ totals }: { totals: DocTotal[] }) {
  const gap = useGap();
  if (totals.length === 0) return null;
  return (
    <View wrap={false} style={{ alignSelf: 'flex-end', width: 230, marginBottom: gap(16, 8) }}>
      {totals.map((t) => (
        <View key={t.label}>
          {t.dividerBefore && <View style={[s.rule, { marginVertical: 4 }]} />}
          <View
            style={[
              s.spaceBetween,
              {
                paddingVertical: t.grand ? gap(5, 3) : gap(2, 1),
                paddingHorizontal: t.grand ? 7 : 0,
                backgroundColor: t.grand ? pdfColor.brandTint : pdfColor.paper,
                borderRadius: 3,
                marginTop: t.grand ? 3 : 0,
              },
            ]}
          >
            <Text
              style={{
                color: t.strong || t.grand ? pdfColor.ink : pdfColor.muted,
                fontWeight: t.strong || t.grand ? pdfWeight.bold : pdfWeight.regular,
                fontSize: t.grand ? pdfSize.subheading : pdfSize.body,
              }}
            >
              {t.label}
            </Text>
            <Text
              style={{
                fontWeight: t.strong || t.grand ? pdfWeight.bold : pdfWeight.medium,
                fontSize: t.grand ? pdfSize.subheading : pdfSize.body,
                color:
                  t.tone === 'success' ? pdfColor.success : t.tone === 'danger' ? pdfColor.danger : pdfColor.ink,
              }}
            >
              {(t.prefix ?? '') + formatMoney(t.value)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function PdfNotes({ notes }: { notes: { title: string; text: string }[] }) {
  const gap = useGap();
  const visible = notes.filter((n) => n.text.trim().length > 0);
  if (visible.length === 0) return null;
  return (
    <View style={{ marginBottom: gap(14, 6) }}>
      {visible.map((n) => (
        <View key={n.title} wrap={false} style={{ marginBottom: 8 }}>
          <Text style={s.overline}>{n.title}</Text>
          <Text style={[s.muted, { marginTop: 3 }]}>{n.text}</Text>
        </View>
      ))}
    </View>
  );
}

/** Signature lines at the foot of documents that are signed off on paper. */
export function PdfSignatures({ labels }: { labels: string[] }) {
  const gap = useGap();
  if (labels.length === 0) return null;
  return (
    <View wrap={false} style={[s.row, { marginTop: gap(36, 22), justifyContent: 'space-between' }]}>
      {labels.map((label) => (
        <View key={label} style={{ width: 170 }}>
          <View style={[s.rule, { marginBottom: 4 }]} />
          <Text style={[s.small, s.muted]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}
