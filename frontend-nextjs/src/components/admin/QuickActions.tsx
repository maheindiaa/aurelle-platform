"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  primaryActions,
  secondaryActions,
} from "@/config/adminQuickActions";

export default function QuickActions() {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close panel after navigation
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Outside click/touch and Escape key
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={panelRef}
      className="relative z-[90]"
    >
      {/* Quick Actions Trigger */}

      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls="elarvyn-quick-actions-panel"
        
        className="group inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#b58b48] px-3 text-[10px] font-semibold tracking-normal text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#96713a] hover:shadow-md sm:h-auto sm:gap-2 sm:px-6 sm:py-3 sm:text-xs sm:tracking-[0.15em]"

      >
        <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">
          ✦
        </span>
        <span>Quick Actions</span>
      </button>

      {/* Compact Floating Panel */}

      {isOpen && (
        <section
          id="elarvyn-quick-actions-panel"
          aria-label="Quick Actions"
          className="absolute right-0 top-[calc(100%+9px)] w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-lg border border-[#c9a875]/30 bg-[#f8f5ef] text-[#211912] shadow-2xl"
        >
          {/* Panel Header */}

          <div className="flex items-center justify-between border-b border-[#c9a875]/25 px-3 py-2.5">
            <div>
              <p className="font-serif text-base">
                Quick Actions
              </p>
              <p className="mt-0.5 text-[9px] tracking-[0.16em] text-[#8b7963]">
                ELARVYN ADMINISTRATION
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close Quick Actions"
              className="flex h-7 w-7 items-center justify-center rounded-full text-lg text-[#766b5e] transition hover:bg-[#e9e1d5] hover:text-[#211912]"
            >
              ×
            </button>
          </div>

          <div className="p-3">

            {/* Style 1: Primary Action Cards */}

            <div className="mb-2 flex items-center justify-between">
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#92734d]">
                FREQUENTLY USED
              </p>
              <span className="text-[9px] text-[#9a8b78]">
                {String(primaryActions.length).padStart(2, "0")} ACTIONS
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {primaryActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  onClick={() => setIsOpen(false)}
                  className="group flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-md border border-[#c9a875]/35 bg-white px-1.5 py-2 text-center transition hover:border-[#a18455] hover:bg-[#f1e8d9]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#211912] text-sm text-[#e7d1a9] transition group-hover:bg-[#a18455] group-hover:text-white">
                    {action.icon}
                  </span>

                  <span className="text-[10px] font-medium leading-tight text-[#30251b]">
                    {action.label}
                  </span>
                </Link>
              ))}
            </div>

            {/* Style 2: Compact Quick Links */}

            <div className="mb-1 mt-3 border-t border-[#c9a875]/20 pt-2.5">
              <p className="mb-1 text-[9px] font-semibold tracking-[0.16em] text-[#92734d]">
                MORE SHORTCUTS
              </p>

              <div className="space-y-0.5">
                {secondaryActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    onClick={() => setIsOpen(false)}
                    className="flex min-h-8 items-center gap-3 rounded px-2 py-1.5 text-[11px] text-[#514638] transition hover:bg-[#eee6d9] hover:text-[#211912]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#e9dfcf] text-xs text-[#8a6841]">
                      {action.icon}
                    </span>

                    <span className="flex-1">
                      {action.label}
                    </span>

                    <span className="text-xs text-[#a18455]">
                      ↗
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Panel Footer */}

          <div className="border-t border-[#c9a875]/20 bg-[#f1ece3] px-3 py-2">
            <p className="text-[9px] tracking-wide text-[#887a68]">
              TIMELESS BY DESIGN. ETERNAL BY NATURE.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
