import Link from "next/link";

type BreadcrumbProps = {
  currentPage: string;
};

export default function Breadcrumb({ currentPage }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-8 sm:py-6 lg:px-16 lg:py-7"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] leading-5 tracking-[0.12em] text-[#8b8175] sm:gap-x-3 sm:text-[11px] sm:tracking-[0.16em]">
        <Link href="/" className="shrink-0 transition hover:text-[#a17c43]">
          HOME
        </Link>

        <span aria-hidden="true">/</span>

        <Link
          href="/products"
          className="shrink-0 transition hover:text-[#a17c43]"
        >
          COLLECTION
        </Link>

        <span aria-hidden="true">/</span>

        <span className="min-w-0 break-words text-[#a17c43]">
          {currentPage.toUpperCase()}
        </span>
      </div>
    </nav>
  );
}