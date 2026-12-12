import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { useSearchProducts } from '../../hooks/useCatalog';
import { useDebounce } from '../../hooks/useDebounce';
import { formatInr } from '../../lib/format';
import { useAuthStore } from '../../stores/auth.store';
import { useCartStore } from '../../stores/cart.store';

export function Navbar() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showSuggest, setShowSuggest] = useState(false);

  const debouncedQuery = useDebounce(searchText, 250);
  const { data: suggestions } = useSearchProducts(debouncedQuery, 1, 5);

  const items = useCartStore((s) => s.items);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const user = useAuthStore((s) => s.user);
  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    setShowSuggest(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-void/95 backdrop-blur-md">
      <div className="bg-acid px-4 py-1 text-center font-display text-[11px] font-bold uppercase tracking-widest text-void">
        FREE SHIPPING ON ORDERS ABOVE ₹1,999 — USE CODE MAD10 FOR 10% OFF
      </div>

      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="p-1 text-ink md:hidden"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <Link
            to="/"
            className="font-display text-2xl font-bold tracking-tighter text-ink hover:text-acid"
          >
            {BRAND_CONFIG.name}
          </Link>
        </div>

        <div className="hidden items-center gap-6 font-display text-xs font-bold uppercase tracking-widest md:flex">
          <Link to="/store" className="hover:text-acid">
            Shop All
          </Link>
          <Link to="/store?category=oversized-drops" className="hover:text-acid">
            Oversized
          </Link>
          <Link to="/store?category=cyber-glitch" className="hover:text-acid">
            Cyber & Glitch
          </Link>
          <Link to="/about" className="hover:text-acid">
            About
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchText}
                onFocus={() => setShowSuggest(true)}
                onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setShowSuggest(true);
                }}
                placeholder="Search tees..."
                aria-label="Search products"
                className="w-48 border border-subtle bg-surface py-1.5 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:w-64 focus:border-acid focus:outline-none transition-all"
              />
            </form>

            {showSuggest && debouncedQuery.trim().length >= 2 && suggestions && (
              <div className="absolute right-0 mt-1 w-72 border border-subtle bg-surface shadow-2xl">
                {suggestions.items.length === 0 ? (
                  <p className="p-3 text-xs text-muted">No matching tees found.</p>
                ) : (
                  <ul>
                    {suggestions.items.map((p) => (
                      <li key={p.id}>
                        <Link
                          to={`/product/${p.slug}`}
                          onClick={() => setShowSuggest(false)}
                          className="flex items-center gap-3 p-2.5 hover:bg-elevated"
                        >
                          {p.images[0] && (
                            <img
                              src={p.images[0].url}
                              alt={p.name}
                              className="h-10 w-8 object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-xs font-bold">{p.name}</p>
                            <p className="text-xs text-acid">{formatInr(p.basePricePaise)}</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My account' : 'Sign in'}
            className="p-1.5 text-ink hover:text-acid"
          >
            <User className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open shopping bag"
            className="relative flex items-center gap-1.5 border border-subtle bg-surface px-3 py-1.5 font-display text-xs font-bold uppercase hover:border-acid"
          >
            <ShoppingBag className="h-4 w-4 text-acid" />
            <span>{cartCount}</span>
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-subtle bg-surface px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search tees..."
              aria-label="Search products"
              className="flex-1 border border-subtle bg-void px-3 py-2 text-xs text-ink"
            />
          </form>
          <div className="flex flex-col gap-3 font-display text-sm font-bold uppercase tracking-wider">
            <Link to="/store" onClick={() => setMobileOpen(false)}>
              Shop All
            </Link>
            <Link to="/store?category=oversized-drops" onClick={() => setMobileOpen(false)}>
              Oversized Drops
            </Link>
            <Link to="/store?category=cyber-glitch" onClick={() => setMobileOpen(false)}>
              Cyber & Glitch
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)}>
              About
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
