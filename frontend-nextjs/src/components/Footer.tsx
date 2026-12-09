"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { footerGroups } from "@/config/footer";
import { socialLinks } from "@/config/social";
import FooterContact from "@/components/contact/FooterContact";

/* =========================================
   SOCIAL MEDIA ICONS
========================================= */

function SocialIcon({ name }: { name: string }) {
  const iconName = name.trim().toLowerCase();

  const common = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "currentColor",
    "aria-hidden": true as const,
  };

  switch (iconName) {
    case "instagram":
      return (
        <svg {...common}>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="17.5" cy="6.8" r="1.1" />
        </svg>
      );

    case "facebook":
      return (
        <svg {...common}>
          <path d="M13.5 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.7V3.7c-.8-.1-1.6-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8z" />
        </svg>
      );

    case "pinterest":
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 0 0-3.6 19.3c0-.8 0-1.7.2-2.5l1.3-5.5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.6 0 1-.6 2.5-.9 3.9-.3 1.2.6 2.1 1.7 2.1 2 0 3.4-2.6 3.4-5.6 0-2.3-1.5-4.1-4.3-4.1-3.1 0-5 2.3-5 4.8 0 .9.3 1.8.8 2.3.2.2.2.3.1.6l-.3 1c-.1.3-.3.4-.6.3-1.5-.6-2.2-2.1-2.2-3.9 0-2.9 2.5-6.4 7.5-6.4 4 0 6.7 2.9 6.7 6.1 0 4.2-2.3 7.4-5.7 7.4-1.1 0-2.2-.6-2.6-1.3l-.7 2.7c-.2.9-.7 1.7-1.1 2.4A10 10 0 1 0 12 2z" />
        </svg>
      );

    case "youtube":
      return (
        <svg {...common}>
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z" />
        </svg>
      );

    case "x":
    case "twitter":
      return (
        <svg {...common}>
          <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.847h-7.406l-5.8-7.584-6.64 7.584H.474l8.6-9.83L0 1.153h7.594l5.243 6.932 6.064-6.932Zm-1.29 19.49h2.039L6.486 3.24H4.298L17.61 20.643Z" />
        </svg>
      );

    default:
      return (
        <span className="text-[12px] font-bold">
          {name.charAt(0).toUpperCase()}
        </span>
      );
  }
}

/* =========================================
   SOCIAL LINK COMPONENT
========================================= */

function SocialLinkItem({
  name,
  url,
}: {
  name: string;
  url: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={name}
      title={name}
      data-social-name={name}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-[#c9bca9] transition-all duration-300 hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e]"
    >
      <SocialIcon name={name} />
    </a>
  );
}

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

  const isTargetAccordion =
    title.trim().toUpperCase() === "EXPLORE" ||
    title.trim().toUpperCase() === "CLIENT CARE" ||
    title.trim().toUpperCase() === "THE HOUSE";

  return (
    <div className="border-b border-white/10 py-3 lg:border-0 lg:py-0">
      <button
        type="button"
        onClick={() => {
          if (isTargetAccordion) {
            setIsOpen((previous) => !previous);
          }
        }}
        aria-expanded={isTargetAccordion ? isOpen : undefined}
        className="flex w-full items-center justify-between text-left lg:mb-4"
      >
        <span className="text-[12px] font-semibold tracking-[0.16em] text-[#e7d1a9]">
          {title}
        </span>

        {isTargetAccordion && (
          <span className="text-lg leading-none text-[#c9a875] lg:hidden">
            {isOpen ? "−" : "+"}
          </span>
        )}
      </button>

      <div
        className={`mt-3 space-y-2.5 lg:mt-0 ${
          isTargetAccordion
            ? isOpen
              ? "block"
              : "hidden lg:block"
            : "block"
        }`}
      >
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="block w-fit text-[12px] leading-5 text-[#b7a99a] transition-colors duration-300 hover:text-[#e7d1a9]"
          >
            {link.label}
          </Link>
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
  const [isLoading, setIsLoading] = useState(false);
  const [messageType, setMessageType] = useState<
    "success" | "error" | ""
  >("");

  // Ensure X is displayed even if the config entry is missing.
  const hasXSocialLink = socialLinks.some(
    (social) => ["x", "twitter"].includes(social.name.trim().toLowerCase())
  );

  async function handleNewsletterSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!email.trim() || isLoading) return;

    setIsLoading(true);
    setMessage("");
    setMessageType("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"}/api/newsletter/subscribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to subscribe. Please try again."
        );
      }

      setMessage(data.message);
      setMessageType("success");
      setEmail("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

      setMessageType("error");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <footer className="w-full overflow-hidden bg-[#120e0b] text-[#e8dfd2]">
      <div className="mx-auto max-w-[1500px] px-5 pb-5 pt-8 sm:px-8 lg:px-[5.5%] lg:pb-5 lg:pt-9">

        {/* TOP: BRAND + NAVIGATION */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] lg:gap-8">

          {/* BRAND */}

          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <Link href="/" className="inline-block">
              <span className="block font-serif text-[32px] tracking-[0.20em] text-[#e7d1a9]">
                ELARVYN
              </span>

              <span className="mt-1.5 block text-center text-[12px] tracking-[0.20em] text-[#c9a875]">
                FINE JEWELLERY HOUSE
              </span>
            </Link>

            <p className="mt-4 text-[12px] leading-6 tracking-[0.12em] text-[#b7a99a]">
              TIMELESS BY DESIGN.
              <br />
              ETERNAL BY NATURE.
            </p>

            <p className="mt-2 max-w-[270px] text-[12px] leading-5 text-[#a99b8c]">
              Celebrating individuality through timeless craftsmanship and
              enduring elegance.
            </p>

            {/* SOCIAL LINKS */}

            <div className="mt-4">
              <p className="mb-2.5 text-[12px] font-semibold tracking-[0.14em] text-[#c9a875]">
                FOLLOW OUR JOURNEY
              </p>

              <div
                className="flex items-center justify-center gap-2.5 lg:justify-start"
                data-social-container
              >
                {socialLinks.map((social) => (
                  <SocialLinkItem
                    key={social.name}
                    name={social.name}
                    url={social.url}
                  />
                ))}

                {/* Permanent X fallback: only when config has no X */}
                {!hasXSocialLink && (
                  <SocialLinkItem
                    name="X"
                    url="https://x.com/"
                  />
                )}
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

          {/* CONTACT & SUPPORT */}
          <FooterContact />
        </div>

        {/* NEWSLETTER */}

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
              Be the first to discover new collections, exclusive launches and
              stories from the House of ELARVYN.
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
                disabled={isLoading}
                className="min-h-11 border border-[#c9a875] bg-[#c9a875] px-6 text-[12px] font-semibold tracking-[0.12em] text-[#17120e] transition-all duration-300 hover:bg-transparent hover:text-[#e7d1a9] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "SUBSCRIBING..." : "JOIN THE LIST →"}
              </button>
            </form>

            {message && (
              <p
                role="status"
                aria-live="polite"
                className={`mt-2 text-[12px] ${
                  messageType === "success"
                    ? "text-[#d9bd88]"
                    : "text-red-400"
                }`}
              >
                {message}
              </p>
            )}

            <p className="mt-2 text-[12px] leading-5 text-[#a99b8c]">
              By subscribing, you agree to receive updates from ELARVYN.
            </p>
          </div>
        </section>

        {/* SHOPPING ASSURANCE */}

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

        {/* COPYRIGHT */}

        <div className="flex flex-col items-center gap-3 border-t border-white/15 pt-4 text-center text-[12px] text-[#a99b8c] sm:flex-row sm:justify-between sm:text-left">
          <p>
            © {new Date().getFullYear()} ELARVYN FINE JEWELLERY HOUSE
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link
              href="/privacy"
              className="transition hover:text-[#e7d1a9]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms"
              className="transition hover:text-[#e7d1a9]"
            >
              Terms &amp; Conditions
            </Link>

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
