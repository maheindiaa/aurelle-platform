import type { ReactNode } from "react";
import Link from "next/link";
import Header from "@/components/Header";

type AccountPageLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  actions?: ReactNode;
};

export default function AccountPageLayout({
  title,
  subtitle,
  children,
  actions,
}: AccountPageLayoutProps) {
  return (
    <>
      <Header variant="inner" />

      <main className="min-h-screen bg-[#f6f1e9] px-4 pb-12 pt-32 sm:px-6 sm:pt-36 lg:px-8">
        <div className="mx-auto max-w-6xl">

          <div className="mb-6 sm:mb-8">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-[#81776b]"
            >
              <Link href="/" className="transition hover:text-[#a17d4b]">
                Home
              </Link>

              <span>/</span>

              <Link
                href="/account"
                className="transition hover:text-[#a17d4b]"
              >
                My Account
              </Link>

              <span>/</span>

              <span className="text-[#a17d4b]">{title}</span>
            </nav>

            <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#ded7cb] pb-6 sm:pb-7">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#a17d4b]">
                  ELARVYN · PRIVATE CLIENT
                </p>

                <h1 className="mt-3 font-serif text-3xl text-[#211b16] sm:text-4xl">
                  {title}
                </h1>

                <p className="mt-2 text-sm leading-6 text-[#70665b]">
                  {subtitle}
                </p>
              </div>

              {actions && <div className="shrink-0">{actions}</div>}
            </div>
          </div>

          {children}

        </div>
      </main>
    </>
  );
}
