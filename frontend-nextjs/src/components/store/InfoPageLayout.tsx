import Link from "next/link";
import type { ReactNode } from "react";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";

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
    <>
      <Header variant="inner" />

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
          </div>
        </section>

        <Breadcrumb currentPage={title} />

        <section className="mx-auto max-w-6xl px-5 pb-12 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
          {children}
        </section>
      </main>

      <Footer />
    </>
  );
}
