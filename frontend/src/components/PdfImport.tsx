import { useRef, useState } from 'react';
import { type LeafletResult, uploadLeaflet } from '../api';
import type { Shop } from '../types';

type Props = {
  token: string;
  shops: Shop[];
  onImported: (result: LeafletResult) => void;
};

// Logo files live in public/logos/<shop>.svg. If one is missing the shop name
// is shown instead, so a new shop never breaks the page.
function logoFor(shop: Shop): string {
  return `/logos/${shop.name.toLowerCase()}.svg`;
}

export default function PdfImport({ token, shops, onImported }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingLogos, setMissingLogos] = useState<number[]>([]);

  function choose(selected: Shop): void {
    setShop(selected);
    setError(null);
    inputRef.current?.click();
  }

  async function send(file: File | undefined): Promise<void> {
    setError(null);

    if (!file || !shop) {
      return;
    }

    // Checked here for a quick answer; the server checks the bytes again.
    if (file.type !== 'application/pdf') {
      setError('Pasirink PDF failą.');
      return;
    }

    setBusy(true);

    try {
      onImported(await uploadLeaflet(shop.id, file, token));
    } catch (caught: unknown) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);

      // Let the same file be picked again after an error.
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <div>
      <p className="tab-intro">
        Pasirink prekybos centrą ir įkelk jo savaitinį leidinį PDF formatu.
        Prekes ir kainas iš leidinio nuskaito Claude API, jos patikrinamos ir
        įrašomos į duomenų bazę. Failas iki 25 MB.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(event) => void send(event.target.files?.[0])}
      />

      <div className="shop-grid">
        {shops.map((option) => (
          <div className="shop-card" key={option.id}>
            <div className="shop-logo">
              {missingLogos.includes(option.id) ? (
                <span className="logo-fallback">{option.name}</span>
              ) : (
                <img
                  src={logoFor(option)}
                  alt={option.name}
                  onError={() => setMissingLogos((current) => [...current, option.id])}
                />
              )}
            </div>

            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={() => choose(option)}
            >
              {busy && shop?.id === option.id ? 'Skaitoma…' : 'Įkelti PDF'}
            </button>
          </div>
        ))}
      </div>

      {busy && (
        <p className="alert">
          Leidinys siunčiamas Claude API ir skaitomas. Didelis leidinys gali
          užtrukti kelias minutes — nepalik puslapio.
        </p>
      )}

      {error && <p className="alert error">{error}</p>}
    </div>
  );
}
