
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Header({
  variant = "default",
}: {
  variant?: "default" | "inner";
}) {
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const isOverlayOpen = menuOpen || searchOpen;

    document.body.style.overflow = isOverlayOpen ? "hidden" : "";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen, searchOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = searchQuery.trim();
    if (!query) return;

    setSearchOpen(false);
    setSearchQuery("");

    router.push(`/products?search=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <header
        className={`site-header ${
          scrolled || variant === "inner" ? "is-scrolled" : ""
        }`}
      >
        <div className="topbar">
          <span>INDIA&nbsp; | &nbsp;INR ₹</span>

          <span className="topbar-center">
            COMPLIMENTARY SHIPPING &nbsp; | &nbsp;
            CERTIFIED JEWELLERY &nbsp; | &nbsp; LIFETIME CARE
          </span>

          <a href="/contact">BOOK AN APPOINTMENT</a>
        </div>

        <nav className="navbar">
          <button
            className="desktop-menu-trigger"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
          >
            <span className="menu-lines">☰</span>
            <span>MENU</span>
          </button>

          <button
            className="mobile-menu-button"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            ☰
          </button>

          <a href="/" className="brand">
            ELARVYN
            <small>FINE JEWELLERY HOUSE</small>
          </a>

          <div className="nav-actions">
            <button
              type="button"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
            >
              ⌕
            </button>

            <a href="/wishlist" aria-label="Wishlist">♡</a>
            <a href="/account" aria-label="Account">♙</a>
            <a href="/cart" aria-label="Shopping bag">♧</a>
          </div>
        </nav>
      </header>

      {/* Drawer backdrop */}
      <button
        className={`drawer-backdrop ${menuOpen ? "active" : ""}`}
        type="button"
        aria-label="Close menu"
        onClick={closeMenu}
        tabIndex={menuOpen ? 0 : -1}
      />

      {/* Side navigation drawer */}
      <aside
        className={`site-menu-drawer ${menuOpen ? "active" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div className="drawer-header">
          <span className="drawer-brand">
            ELARVYN
            <small>FINE JEWELLERY HOUSE</small>
          </span>

          <button
            type="button"
            className="drawer-close"
            onClick={closeMenu}
            aria-label="Close menu"
            tabIndex={menuOpen ? 0 : -1}
          >
            ✕ <span>CLOSE</span>
          </button>
        </div>

        <div className="drawer-content">
          <p className="drawer-heading">DISCOVER ELARVYN</p>

          <a href="#new-arrivals" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>
            New Arrivals
          </a>
          <a href="#categories" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>
            Jewellery
          </a>
          <a href="#collections" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>
            Collections
          </a>
          <a href="#story" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>
            The House
          </a>

          <div className="drawer-divider" />

          <p className="drawer-heading">SHOP BY CATEGORY</p>

          <a href="/products?category=rings" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Rings</a>
          <a href="/products?category=necklaces" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Necklaces</a>
          <a href="/products?category=earrings" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Earrings</a>
          <a href="/products?category=bracelets" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Bracelets</a>

          <div className="drawer-divider" />

          <p className="drawer-heading">CUSTOMER CARE</p>

          <a href="/contact" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Contact Us</a>
          <a href="/appointment" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1}>Book an Appointment</a>
        </div>

        <div className="drawer-footer">
          TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </div>
      </aside>

      {/* Search overlay */}
      {searchOpen && (
        <div className="search-overlay">
          <button
            className="search-close"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
          >
            ✕
          </button>

          <div className="search-content">
            <p>DISCOVER ELARVYN</p>
            <h2>What are you looking for?</h2>

            <form onSubmit={handleSearch} className="search-form">
              <input
                type="search"
                placeholder="Search rings, necklaces, earrings..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                autoFocus
              />
              <button type="submit">SEARCH</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
