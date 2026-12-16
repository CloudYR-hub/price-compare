import { useState } from 'react';
import type { LeafletResult } from '../api';
import ManualEntry from './ManualEntry';
import PdfImport from './PdfImport';
import type { ProductWithPrices, Shop } from '../types';

type Props = {
  token: string;
  products: ProductWithPrices[];
  shops: Shop[];
  onDataChanged: () => void;
};

type AdminTab = 'pdf' | 'manual';

// One line in the "what was added" list under the tabs.
type Entry = {
  id: number;
  at: string;
  text: string;
  detail?: string[];
  warning?: string | null;
};

let nextEntryId = 1;

export default function AdminPage({ token, products, shops, onDataChanged }: Props) {
  const [tab, setTab] = useState<AdminTab>('pdf');
  const [entries, setEntries] = useState<Entry[]>([]);

  function addEntry(entry: Omit<Entry, 'id' | 'at'>): void {
    const at = new Date().toLocaleTimeString('lt-LT');
    setEntries((current) => [{ ...entry, id: nextEntryId++, at }, ...current]);
    onDataChanged();
  }

  function onImported(result: LeafletResult): void {
    addEntry({
      text: `Leidinys įkeltas: ${result.shop}`,
      warning: result.shop_warning,
      detail: [
        `Perskaityta prekių: ${result.products_read}`,
        `Naujos prekės: ${result.products_created}`,
        `Įrašyta kainų: ${result.prices_added}`,
        ...(result.prices_already_known > 0
          ? [`Jau buvo duomenų bazėje: ${result.prices_already_known}`]
          : []),
        ...(result.valid_from
          ? [`Galioja: ${result.valid_from}${result.valid_until ? ` – ${result.valid_until}` : ''}`]
          : []),
        ...(result.skipped.length > 0
          ? [
              `Praleista (netinkami duomenys): ${result.skipped.length} — ` +
                result.skipped.map((item) => item.name).join(', '),
            ]
          : []),
        ...(result.usage
          ? [
              `Claude API: ${result.usage.input_tokens} įvesties / ` +
                `${result.usage.output_tokens} išvesties žetonų`,
            ]
          : []),
      ],
    });
  }

  return (
    <section className="card admin-page">
      <div className="card-head">
        <h2>Administravimas</h2>
        <span className="muted tiny">Matoma tik administratoriams</span>
      </div>

      <div className="subtabs">
        <button
          type="button"
          className={tab === 'pdf' ? 'subtab active' : 'subtab'}
          onClick={() => setTab('pdf')}
        >
          Leidinio importas
        </button>
        <button
          type="button"
          className={tab === 'manual' ? 'subtab active' : 'subtab'}
          onClick={() => setTab('manual')}
        >
          Prekių įrašymas
        </button>
      </div>

      {tab === 'pdf' ? (
        <PdfImport token={token} shops={shops} onImported={onImported} />
      ) : (
        <ManualEntry
          token={token}
          products={products}
          shops={shops}
          onSaved={(text) => addEntry({ text })}
        />
      )}

      <div className="summary-block">
        <h3>Kas buvo įrašyta</h3>

        {entries.length === 0 && (
          <p className="muted tiny">Kol kas nieko neįrašyta šioje sesijoje.</p>
        )}

        <ul className="entry-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <div className="entry-head">
                <strong>{entry.text}</strong>
                <span className="muted tiny">{entry.at}</span>
              </div>

              {entry.warning && <p className="alert warn-box">{entry.warning}</p>}

              {entry.detail && (
                <ul className="entry-detail">
                  {entry.detail.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
