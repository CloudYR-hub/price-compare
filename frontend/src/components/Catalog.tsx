import type { ProductWithPrices, Shop } from '../types';
import { formatEuro, formatSize, formatUnitPrice } from '../format';

type Props = {
  products: ProductWithPrices[];
  shops: Shop[];
  search: string;
  loading: boolean;
  error: string | null;
  onAdd: (product: ProductWithPrices) => void;
};

// The cheapest price in a row, so that cell can be highlighted.
function cheapestPrice(product: ProductWithPrices): number | null {
  if (product.prices.length === 0) {
    return null;
  }

  return Math.min(...product.prices.map((row) => Number(row.price)));
}

export default function Catalog({
  products,
  shops,
  search,
  loading,
  error,
  onAdd,
}: Props) {
  const term = search.trim().toLowerCase();

  // Filtering happens in the browser: the whole catalogue is already loaded.
  const visible =
    term === ''
      ? products
      : products.filter(
          (product) =>
            product.name.toLowerCase().includes(term) ||
            product.category.toLowerCase().includes(term),
        );

  return (
    <section className="card catalog">
      <div className="card-head">
        <h2>Katalogas</h2>
        <span className="muted">
          {visible.length} {visible.length === 1 ? 'prekė' : 'prekės'}
          {term !== '' && ` iš ${products.length}`}
        </span>
      </div>

      {error && <p className="alert error">{error}</p>}
      {loading && <p className="muted pad">Kraunamas katalogas…</p>}

      {!loading && !error && (
        <div className="table-wrap">
          <table className="catalog-table">
            <thead>
              <tr>
                <th className="col-product">Prekė</th>
                <th className="col-size">Dydis</th>
                {shops.map((shop) => (
                  <th key={shop.id} className="col-shop">
                    {shop.name}
                  </th>
                ))}
                <th className="col-add" aria-label="Į krepšelį" />
              </tr>
            </thead>

            <tbody>
              {visible.map((product) => {
                const cheapest = cheapestPrice(product);

                return (
                  <tr key={product.id}>
                    <td className="col-product">
                      <span className="product-name">{product.name}</span>
                      <span className="product-category">{product.category}</span>
                    </td>

                    <td className="col-size muted">
                      {formatSize(product.size, product.unit)}
                    </td>

                    {shops.map((shop) => {
                      const row = product.prices.find(
                        (price) => price.shop_id === shop.id,
                      );

                      if (!row) {
                        return (
                          <td key={shop.id} className="col-shop empty">
                            <span className="dash">—</span>
                          </td>
                        );
                      }

                      const isCheapest = Number(row.price) === cheapest;

                      return (
                        <td
                          key={shop.id}
                          className={isCheapest ? 'col-shop best' : 'col-shop'}
                        >
                          <span className="price">{formatEuro(Number(row.price))}</span>
                          <span className="unit-price">
                            {formatUnitPrice(row.unit_price, product.unit)}
                          </span>
                          {row.is_sale && <span className="tag sale">Akcija</span>}
                        </td>
                      );
                    })}

                    <td className="col-add">
                      <button
                        type="button"
                        className="add"
                        onClick={() => onAdd(product)}
                        title="Įdėti į krepšelį"
                      >
                        +
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {visible.length === 0 && (
            <p className="muted pad">Pagal „{search}“ nieko nerasta.</p>
          )}
        </div>
      )}
    </section>
  );
}
