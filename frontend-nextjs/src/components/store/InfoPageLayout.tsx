import Link from "next/link";
import type { ReactNode } from "react";

type InfoPageLayoutProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export default function InfoPageLayout({
  eyebrow,
  title,
  description,
  children,
}: InfoPageLayoutProps) {
  return (
    <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
      <section className="border-b border-[#d9cbb7] bg-[#17120e] px-5 py-16 text-center text-[#f6f1e9] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-4xl">
          <p className="text-[12px] font-semibold tracking-[0.24em] text-[#c9a875]">
            {eyebrow}
          </p>

          <h1 className="mt-4 font-serif text-4xl font-normal tracking-wide sm:text-5xl lg:text-6xl">
            {title}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#c9bca9] sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex justify-center">
            <Link
              href="/"
              className="border-b border-[#c9a875] pb-1 text-[12px] tracking-[0.16em] text-[#e7d1a9] transition hover:text-white"
            >
              HOME
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        {children}
      </section>
    </main>
  );
}