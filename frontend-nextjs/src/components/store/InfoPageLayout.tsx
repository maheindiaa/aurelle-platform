import type { ReactNode } from "react";

import Header from "@/components/Header";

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

      <main className="min-h-screen overflow-x-clip bg-[#f6f1e9] pt-[78px] text-[#17120e] sm:pt-[78px] lg:pt-[113px]">
        {/* Page Hero */}
        <section className="border-b border-[#d9cbb7] bg-[#17120e] px-4 py-8 text-center text-[#f6f1e9] sm:px-5 sm:py-14 lg:py-16">
          <div className="mx-auto max-w-4xl">
            <p className="text-[12px] font-semibold tracking-[0.16em] text-[#c9a875] sm:tracking-[0.20em]">
              {eyebrow}
            </p>

            <h1 className="mt-2 font-serif text-3xl font-normal leading-tight tracking-wide sm:mt-4 sm:text-5xl lg:text-6xl">
              {title}
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-[13px] leading-6 text-[#c9bca9] sm:mt-5 sm:text-base sm:leading-7">
              {description}
            </p>
          </div>
        </section>

        <Breadcrumb currentPage={title} />

        {/* Page Content */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-8 sm:pb-12 lg:px-10 lg:pb-16">
          {children}
        </section>
      </main>

      
    </>
  );
}