import Link from "next/link";

type BreadcrumbProps = {
  currentPage: string;
};

export default function Breadcrumb({ currentPage }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-16"
    >
      <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] text-[#8b8175]">
        <Link href="/" className="transition hover:text-[#a17c43]">
          HOME
        </Link>

        <span>/</span>

        <Link
          href="/products"
          className="transition hover:text-[#a17c43]"
        >
          COLLECTION
        </Link>

        <span>/</span>

        <span className="text-[#a17c43]">
          {currentPage.toUpperCase()}
        </span>
      </div>
    </nav>
  );
}
