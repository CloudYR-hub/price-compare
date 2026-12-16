import { useCallback, useEffect, useState } from 'react';
import './App.css';
import { getCatalog, getShops } from './api';
import AdminPage from './components/AdminPage';
import AuthPage from './components/AuthPage';
import BasketPanel, { type BasketItem } from './components/BasketPanel';
import Catalog from './components/Catalog';
import type { AuthUser, ProductWithPrices, Shop } from './types';

type Page = 'catalog' | 'admin';

export default function App() {
  // The token is kept in memory only. Nothing is written to localStorage, so a
  // script injected into the page has nothing stored to steal.
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [page, setPage] = useState<Page>('catalog');
  const [products, setProducts] = useState<ProductWithPrices[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [items, setItems] = useState<BasketItem[]>([]);

  const load = useCallback(async (): Promise<void> => {
    setError(null);

    try {
      // One request for the catalogue with prices, one for the shop columns.
      const [loadedProducts, loadedShops] = await Promise.all([getCatalog(), getShops()]);
      setProducts(loadedProducts);
      setShops(loadedShops);
    } catch (caught: unknown) {
      setError(
        `${(caught as Error).message}. Ar paleistas backend (https://localhost:3000)?`,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Only load the catalogue once somebody is logged in.
  useEffect(() => {
    if (token) {
      void load();
    }
  }, [token, load]);

  function addToBasket(product: ProductWithPrices): void {
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(item.quantity + 1, 99) }
            : item,
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  }

  function changeQuantity(productId: number, quantity: number): void {
    if (quantity < 1 || quantity > 99) {
      return;
    }

    setItems((current) =>
      current.map((item) => (item.product.id === productId ? { ...item, quantity } : item)),
    );
  }

  function logout(): void {
    setToken(null);
    setUser(null);
    setItems([]);
    setPage('catalog');
    setProducts([]);
    setLoading(true);
  }

  // Not logged in: the login page is the whole app.
  if (!token || !user) {
    return (
      <AuthPage
        onLogin={(newToken, newUser) => {
          setToken(newToken);
          setUser(newUser);
        }}
      />
    );
  }

  const basketCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="page">
      <header className="site-header">
        <div className="header-inner">
          <button type="button" className="brand" onClick={() => setPage('catalog')}>
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-text">
              Price<strong>Compare</strong>
            </span>
          </button>

          {page === 'catalog' ? (
            <div className="search-box">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="search-icon">
                <circle cx="11" cy="11" r="7" />
                <path d="M16.5 16.5 21 21" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Ieškok prekės, pvz. „pienas“"
                aria-label="Prekių paieška"
              />
            </div>
          ) : (
            <span />
          )}

          <div className="header-actions">
            {user.role === 'admin' && (
              <nav className="page-nav">
                <button
                  type="button"
                  className={page === 'catalog' ? 'tab active' : 'tab'}
                  onClick={() => setPage('catalog')}
                >
                  Katalogas
                </button>
                <button
                  type="button"
                  className={page === 'admin' ? 'tab active' : 'tab'}
                  onClick={() => setPage('admin')}
                >
                  Administravimas
                </button>
              </nav>
            )}

            {page === 'catalog' && (
              <span className="basket-chip" aria-live="polite">
                Krepšelis
                <strong>{basketCount}</strong>
              </span>
            )}

            <span className="user-chip" title={user.email}>
              {user.email}
              {user.role === 'admin' && <span className="role-tag">admin</span>}
            </span>

            <button type="button" className="small" onClick={logout}>
              Atsijungti
            </button>
          </div>
        </div>
      </header>

      <main className="content">
        {page === 'admin' && user.role === 'admin' ? (
          <AdminPage
            token={token}
            products={products}
            shops={shops}
            onDataChanged={() => void load()}
          />
        ) : (
          <div className="layout">
            <Catalog
              products={products}
              shops={shops}
              search={search}
              loading={loading}
              error={error}
              onAdd={addToBasket}
            />

            <BasketPanel
              items={items}
              onChangeQuantity={changeQuantity}
              onRemove={(productId) =>
                setItems((current) =>
                  current.filter((item) => item.product.id !== productId),
                )
              }
              onClear={() => setItems([])}
            />
          </div>
        )}
      </main>

      <footer className="site-footer">
        <span className="muted tiny">
          KTU „Sistemų API technologijos“ projektas · kainos iš prekybos centrų leidinių
        </span>
      </footer>
    </div>
  );
}
