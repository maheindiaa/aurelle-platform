"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { cartApi } from "@/lib/store/cart-api";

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
  const [cartCount, setCartCount] = useState(0);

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


  useEffect(() => {
    let active = true;

    async function loadCartCount() {
      try {
        const response = await cartApi.get();

        const totalQuantity = (response.data || []).reduce(
          (total, item) => total + Number(item.quantity || 0),
          0
        );

        if (active) {
          setCartCount(totalQuantity);
        }
      } catch {
        if (active) {
          setCartCount(0);
        }
      }
    }

    loadCartCount();

    window.addEventListener("elarvyn-cart-updated", loadCartCount);

    return () => {
      active = false;
      window.removeEventListener(
        "elarvyn-cart-updated",
        loadCartCount
      );
    };
  }, []);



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

          <a href="/appointment">BOOK AN APPOINTMENT</a>
        </div>

        <nav className="navbar" aria-label="Main navigation">
          <button
            className="desktop-menu-trigger"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Open navigation menu"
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

          <a href="/" className="brand" aria-label="ELARVYN home">
            ELARVYN
            <small>FINE JEWELLERY HOUSE</small>
          </a>

          
          <div className="nav-actions">
            {/* Search */}
            <button
              type="button"
              aria-label="Search products"
              title="Search"
              onClick={() => setSearchOpen(true)}
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </button>

            {/* Wishlist */}
            <a
              href="/account/wishlist"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.8 8.8c0 4.5-8.8 10-8.8 10s-8.8-5.5-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />
              </svg>
            </a>

            {/* Customer Account */}
            <a
              href="/account"
              aria-label="My Account"
              title="My Account"
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.8-4 3.2-6 7-6s6.2 2 7 6" />
              </svg>
            </a>

            {/* Shopping Bag / Cart */}
            <a
              href="/cart"
              aria-label={`Shopping Bag${cartCount > 0 ? `, ${cartCount} items` : ""}`}
              title="Shopping Bag"
              className="relative"
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 8h16l-1.2 12H5.2L4 8Z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>

              {cartCount > 0 && (
                <span
                  className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#a17c43] px-1 text-[10px] font-medium leading-none text-white"
                  aria-hidden="true"
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}


            </a>
          </div>

        </nav>
      </header>

      <button
        className={`drawer-backdrop ${menuOpen ? "active" : ""}`}
        type="button"
        aria-label="Close menu"
        onClick={closeMenu}
        tabIndex={menuOpen ? 0 : -1}
      />

      <aside
        className={`site-menu-drawer ${menuOpen ? "active" : ""}`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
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
          >
            ✕ <span>CLOSE</span>
          </button>
        </div>

        <div className="drawer-content">
          <p className="drawer-heading">DISCOVER ELARVYN</p>

          <a href="#new-arrivals" onClick={closeMenu}>New Arrivals</a>
          <a href="#categories" onClick={closeMenu}>Jewellery</a>
          <a href="#collections" onClick={closeMenu}>Collections</a>
          {/* Offers & Privileges */}
          <a href="/offers" onClick={closeMenu}>
            Offers & Privileges
          </a>
          <a href="#story" onClick={closeMenu}>The House</a>

          <div className="drawer-divider" />

          <p className="drawer-heading">SHOP BY CATEGORY</p>

          <a href="/products?category=rings" onClick={closeMenu}>Rings</a>
          <a href="/products?category=necklaces" onClick={closeMenu}>Necklaces</a>
          <a href="/products?category=earrings" onClick={closeMenu}>Earrings</a>
          <a href="/products?category=bracelets" onClick={closeMenu}>Bracelets</a>

          <div className="drawer-divider" />

          <p className="drawer-heading">CUSTOMER CARE</p>

          <a href="/contact" onClick={closeMenu}>Contact Us</a>
          <a href="/appointment" onClick={closeMenu}>Book an Appointment</a>
        </div>

        <div className="drawer-footer">
          TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </div>
      </aside>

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
