import { useState } from 'react';
import { compareBasket } from '../api';
import { formatEuro } from '../format';
import type { BasketResponse, ProductWithPrices } from '../types';

export type BasketItem = {
  product: ProductWithPrices;
  quantity: number;
};

type Props = {
  items: BasketItem[];
  onChangeQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
  onClear: () => void;
};

export default function BasketPanel({
  items,
  onChangeQuantity,
  onRemove,
  onClear,
}: Props) {
  const [result, setResult] = useState<BasketResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function compare(): Promise<void> {
    setError(null);
    setLoading(true);

    try {
      // The whole basket travels with every request: the server stores nothing.
      setResult(
        await compareBasket(
          items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        ),
      );
    } catch (caught: unknown) {
      setError((caught as Error).message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const best = result?.shops.find((shop) => shop.complete);

  return (
    <aside className="card basket">
      <div className="card-head">
        <h2>Krepšelis</h2>
        {items.length > 0 && (
          <button type="button" className="link" onClick={onClear}>
            Išvalyti
          </button>
        )}
      </div>

      {items.length === 0 && (
        <p className="muted pad">
          Paspausk <strong>+</strong> prie prekės, kad įdėtum ją į krepšelį.
        </p>
      )}

      {items.length > 0 && (
        <>
          <ul className="basket-items">
            {items.map((item) => (
              <li key={item.product.id}>
                <span className="basket-name">{item.product.name}</span>

                <div className="stepper">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.product.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    aria-label="Mažiau"
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.product.id, item.quantity + 1)}
                    disabled={item.quantity >= 99}
                    aria-label="Daugiau"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="link remove"
                  onClick={() => onRemove(item.product.id)}
                  aria-label="Išmesti"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <button type="button" className="primary wide" onClick={compare} disabled={loading}>
            {loading ? 'Skaičiuojama…' : 'Palyginti kainas'}
          </button>
        </>
      )}

      {error && <p className="alert error">{error}</p>}

      {result && (
        <div className="results">
          {best && (
            <p className="alert good">
              Pigiausia visas krepšelis: <strong>{best.shop}</strong> —{' '}
              {formatEuro(best.total)}
            </p>
          )}

          {result.shops.map((shop) => (
            <div
              key={shop.shop_id}
              className={shop.complete ? 'result-row' : 'result-row partial'}
            >
              <div className="result-head">
                <span className="result-shop">{shop.shop}</span>
                <span className="result-total">{formatEuro(shop.total)}</span>
              </div>

              {shop.complete ? (
                <span className="muted tiny">Turi visas {shop.found_count} prekes</span>
              ) : (
                <span className="tiny warn">
                  Neturi: {shop.missing.map((item) => item.name).join(', ')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
