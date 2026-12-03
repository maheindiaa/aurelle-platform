
"use client";

import { useState, type FormEvent } from "react";

/* =========================================
   FOOTER NAVIGATION DATA
========================================= */

const footerGroups = [
  {
    title: "EXPLORE",
    links: [
      { label: "All Jewellery", href: "/products" },
      { label: "Rings", href: "/products?category=Rings" },
      { label: "Necklaces", href: "/products?category=Necklaces" },
      { label: "Earrings", href: "/products?category=Earrings" },
      { label: "Collections", href: "/collections" },
      { label: "New Arrivals", href: "/#new-arrivals" },
    ],
  },
  {
    title: "CLIENT CARE",
    links: [
      { label: "Contact Us", href: "/contact" },
      { label: "FAQs", href: "/faq" },
      { label: "Shipping & Returns", href: "/shipping" },
      { label: "Order Tracking", href: "/account/orders" },
      { label: "Jewellery Care", href: "/care" },
    ],
  },
  {
    title: "THE HOUSE",
    links: [
      { label: "Our Story", href: "/about" },
      { label: "Craftsmanship", href: "/about" },
      { label: "Our Philosophy", href: "/about" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
];

/* =========================================
   SOCIAL MEDIA ICONS
========================================= */

const socialLinks = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        className="h-5 w-5">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor"
        className="h-5 w-5">
        <path d="M13.5 21v-8h2.7l.4-3.2h-3.1v-2c0-.9.3-1.6 1.6-1.6h1.7V3.3c-.8-.1-1.6-.2-2.4-.2-2.4 0-4 1.5-4 4.2v2.5H7.7V13h2.7v8h3.1Z" />
      </svg>
    ),
  },
  {
    name: "Pinterest",
    href: "https://www.pinterest.com/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        className="h-5 w-5">
        <circle cx="12" cy="12" r="9" />
        <path d="M10 19l2-7m-1-2c0-3 5-3 5 0 0 2-1 5-3 5-1 0-2-1-2-2" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.5"
        className="h-5 w-5">
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <path d="m10 9 5 3-5 3V9Z" fill="currentColor" />
      </svg>
    ),
  },
];

/* =========================================
   FOOTER NAVIGATION GROUP
========================================= */

function FooterGroup({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-white/10 py-3 lg:border-0 lg:py-0">

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between text-left lg:mb-4 lg:cursor-default"
      >
        <span className="text-[12px] font-semibold tracking-[0.16em] text-[#e7d1a9]">
          {title}
        </span>

        <span className="text-lg text-[#c9a875] lg:hidden">
          {isOpen ? "−" : "+"}
        </span>
      </button>

      <div
        className={`${
          isOpen ? "block" : "hidden"
        } mt-3 space-y-2.5 lg:mt-0 lg:block`}
      >
        {links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="block w-fit text-[12px] leading-5 text-[#b7a99a] transition-colors duration-300 hover:text-[#e7d1a9]"
          >
            {link.label}
          </a>
        ))}
      </div>

    </div>
  );
}

/* =========================================
   SHOPPING BENEFITS
========================================= */

const benefits = [
  {
    icon: "✧",
    title: "COMPLIMENTARY SHIPPING",
    description: "On eligible orders",
  },
  {
    icon: "◇",
    title: "CERTIFIED JEWELLERY",
    description: "Authenticity and quality",
  },
  {
    icon: "↻",
    title: "EASY RETURNS",
    description: "As per our return policy",
  },
  {
    icon: "♡",
    title: "LIFETIME CARE",
    description: "Care for your creations",
  },
];

/* =========================================
   MAIN FOOTER COMPONENT
========================================= */

export default function Footer() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function handleNewsletterSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!email.trim()) return;

    setMessage(
      "Newsletter registration will be available soon."
    );

    setEmail("");
  }

  return (
    <footer className="w-full overflow-hidden bg-[#120e0b] text-[#e8dfd2]">

      <div className="mx-auto max-w-[1500px] px-5 pb-5 pt-8 sm:px-8 lg:px-[5.5%] lg:pb-5 lg:pt-9">

        {/* =================================
            TOP: BRAND + NAVIGATION
        ================================= */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-8">

          {/* BRAND */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">

            <a href="/" className="inline-block">
              <span className="block font-serif text-[32px] tracking-[0.20em] text-[#e7d1a9]">
                ELARVYN
              </span>

              <span className="mt-1.5 block text-center text-[12px] tracking-[0.20em] text-[#c9a875]">
                FINE JEWELLERY HOUSE
              </span>
            </a>

            <p className="mt-4 text-[12px] leading-6 tracking-[0.12em] text-[#b7a99a]">
              TIMELESS BY DESIGN.
              <br />
              ETERNAL BY NATURE.
            </p>

            <p className="mt-2 max-w-[270px] text-[12px] leading-5 text-[#a99b8c]">
              Celebrating individuality through timeless
              craftsmanship and enduring elegance.
            </p>

            {/* SOCIAL */}
            <div className="mt-4">
              <p className="mb-2.5 text-[12px] font-semibold tracking-[0.14em] text-[#c9a875]">
                FOLLOW OUR JOURNEY
              </p>

              <div className="flex items-center justify-center gap-2.5 lg:justify-start">

                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-[#c9bca9] transition-all duration-300 hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e]"
                  >
                    {social.icon}
                  </a>
                ))}

              </div>
            </div>

          </div>

          {/* NAVIGATION COLUMNS */}
          {footerGroups.map((group) => (
            <FooterGroup
              key={group.title}
              title={group.title}
              links={group.links}
            />
          ))}

        </div>

        {/* =================================
            NEWSLETTER
        ================================= */}

        <section
          aria-label="Newsletter subscription"
          className="mt-6 border-t border-white/15 pt-5 lg:mt-7 lg:pt-6"
        >

          <div className="mx-auto max-w-2xl text-center">

            <span className="text-[12px] font-semibold tracking-[0.18em] text-[#c9a875]">
              THE ELARVYN LETTER
            </span>

            <h2 className="mt-2 font-serif text-[27px] font-normal leading-tight text-[#f1e8db] sm:text-[30px]">
              A world of timeless elegance.
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-[12px] leading-5 text-[#aa9c8d]">
              Be the first to discover new collections,
              exclusive launches and stories from the
              House of ELARVYN.
            </p>

            <form
              onSubmit={handleNewsletterSubmit}
              className="mx-auto mt-3 flex max-w-[480px] flex-col gap-2.5 sm:flex-row"
            >

              <input
                type="email"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setMessage("");
                }}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="min-h-11 min-w-0 flex-1 border border-white/20 bg-transparent px-4 text-[12px] text-white outline-none placeholder:text-[#a99b8c] focus:border-[#c9a875]"
              />

              <button
                type="submit"
                className="min-h-11 border border-[#c9a875] bg-[#c9a875] px-6 text-[12px] font-semibold tracking-[0.12em] text-[#17120e] transition-all duration-300 hover:bg-transparent hover:text-[#e7d1a9]"
              >
                JOIN THE LIST →
              </button>

            </form>

            {message && (
              <p
                role="status"
                className="mt-2 text-[12px] text-[#e7d1a9]"
              >
                {message}
              </p>
            )}

            <p className="mt-2 text-[12px] leading-5 text-[#a99b8c]">
              By subscribing, you agree to receive updates from ELARVYN.
            </p>

          </div>

        </section>

        {/* =================================
            SHOPPING ASSURANCE
        ================================= */}

        <section
          aria-label="Shopping benefits"
          className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-white/15 py-4 sm:grid-cols-4 lg:mt-6"
        >

          {benefits.map((benefit) => (
            <div
              key={benefit.title}
              className="flex flex-col items-center text-center"
            >

              <span className="text-xl leading-none text-[#c9a875]">
                {benefit.icon}
              </span>

              <h3 className="mt-2 text-[12px] font-semibold tracking-[0.08em] text-[#e7d1a9]">
                {benefit.title}
              </h3>

              <p className="mt-1 text-[12px] leading-5 text-[#a99b8c]">
                {benefit.description}
              </p>

            </div>
          ))}

        </section>

        {/* =================================
            COPYRIGHT
        ================================= */}

        <div className="flex flex-col items-center gap-3 border-t border-white/15 pt-4 text-center text-[12px] text-[#a99b8c] sm:flex-row sm:justify-between sm:text-left">

          <p>
            © {new Date().getFullYear()} ELARVYN FINE JEWELLERY HOUSE
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">

            <a
              href="/privacy"
              className="transition hover:text-[#e7d1a9]"
            >
              Privacy Policy
            </a>

            <a
              href="/terms"
              className="transition hover:text-[#e7d1a9]"
            >
              Terms & Conditions
            </a>

            <span>INDIA | INR ₹</span>

          </div>

        </div>

        {/* BRAND TAGLINE */}

        <p className="mt-3 text-center text-[12px] tracking-[0.14em] text-[#988a7b]">
          TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>

      </div>

    </footer>
  );
}
