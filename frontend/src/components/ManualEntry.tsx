import { useState } from 'react';
import { createPrice, createProduct } from '../api';
import type { ProductWithPrices, Shop, Unit } from '../types';

type Props = {
  token: string;
  products: ProductWithPrices[];
  shops: Shop[];
  onSaved: (message: string) => void;
};

const UNITS: Unit[] = ['kg', 'l', 'pcs'];

export default function ManualEntry({ token, products, shops, onSaved }: Props) {
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [size, setSize] = useState('1');
  const [unit, setUnit] = useState<Unit>('kg');
  const [category, setCategory] = useState('');

  const [productId, setProductId] = useState('');
  const [shopId, setShopId] = useState('');
  const [price, setPrice] = useState('');
  const [isSale, setIsSale] = useState(false);

  async function addProduct(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);

    try {
      const created = await createProduct(
        { name, size: Number(size), unit, category },
        token,
      );
      onSaved(`Sukurta prekė: ${created.name}`);
      setName('');
      setCategory('');
    } catch (caught: unknown) {
      setError((caught as Error).message);
    }
  }

  async function addPrice(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);

    try {
      await createPrice(
        {
          product_id: Number(productId),
          shop_id: Number(shopId),
          price: Number(price),
          is_sale: isSale,
        },
        token,
      );

      const product = products.find((item) => item.id === Number(productId));
      const shop = shops.find((item) => item.id === Number(shopId));
      onSaved(`Įrašyta kaina: ${product?.name ?? ''} (${shop?.name ?? ''}) ${price} €`);
      setPrice('');
    } catch (caught: unknown) {
      setError((caught as Error).message);
    }
  }

  return (
    <div>
      <p className="tab-intro">
        Prekes ir kainas galima įrašyti ir ranka — tai tie patys endpointai,
        kuriuos naudoja leidinio importas.
      </p>

      <div className="admin-forms">
        <form className="form" onSubmit={addProduct}>
          <h3>Nauja prekė</h3>

          <label>
            Pavadinimas
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>

          <div className="form-row">
            <label>
              Dydis
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                required
              />
            </label>

            <label>
              Vienetas
              <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                {UNITS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Kategorija
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="primary">
            Įrašyti prekę
          </button>
        </form>

        <form className="form" onSubmit={addPrice}>
          <h3>Nauja kaina</h3>

          <label>
            Prekė
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              <option value="">— pasirink —</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>

          <div className="form-row">
            <label>
              Prekybos centras
              <select value={shopId} onChange={(e) => setShopId(e.target.value)} required>
                <option value="">— pasirink —</option>
                {shops.map((shop) => (
                  <option key={shop.id} value={shop.id}>
                    {shop.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Kaina (€)
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>
          </div>

          <label className="checkbox">
            <input
              type="checkbox"
              checked={isSale}
              onChange={(e) => setIsSale(e.target.checked)}
            />
            Akcijinė kaina
          </label>

          <button type="submit" className="primary">
            Įrašyti kainą
          </button>
        </form>
      </div>

      {error && <p className="alert error">{error}</p>}
    </div>
  );
}
