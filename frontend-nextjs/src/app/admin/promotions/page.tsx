"use client";

export default function PromotionsPage() {
  return (
    <main className="min-h-screen bg-[#f7f5f0] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-[1500px]">

        {/* PAGE HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">
              ELARVYN · SALES MANAGEMENT
            </p>

            <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
              Promotions
            </h1>

            <p className="mt-2 text-sm text-[#81796e]">
              Manage special offers and promotional campaigns.
            </p>
          </div>

          <button
            type="button"
            disabled
            className="cursor-not-allowed border border-[#d9c9ad] bg-[#b08a4a] px-5 py-3 text-sm font-medium text-white opacity-70"
          >
            + Create Promotion
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            "Total Promotions",
            "Active Promotions",
            "Scheduled Promotions",
            "Expired Promotions",
          ].map((title) => (
            <div
              key={title}
              className="border border-[#e9e4da] bg-white p-5 sm:p-6"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#81796e]">
                {title}
              </p>
              <p className="mt-5 font-serif text-3xl text-[#29251f]">
                —
              </p>
              <p className="mt-2 text-xs text-[#928a7d]">
                Not configured yet
              </p>
            </div>
          ))}
        </section>

        {/* PROMOTION FILTERS */}
        <section className="mt-7 border border-[#e9e4da] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-serif text-xl text-[#29251f]">
                All Promotions
              </h2>
              <p className="mt-1 text-xs text-[#928a7d]">
                View and manage your promotional offers.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {["All", "Active", "Scheduled", "Expired"].map((filter) => (
                <button
                  key={filter}
                  type="button"
                  disabled
                  className="border border-[#e9e4da] bg-[#fcfbf9] px-4 py-2 text-xs text-[#81796e] opacity-70"
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <input
              type="search"
              disabled
              placeholder="Search promotions..."
              className="w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm text-[#29251f] outline-none"
            />
          </div>

          {/* EMPTY STATE */}
          <div className="mt-6 flex min-h-[300px] flex-col items-center justify-center border border-dashed border-[#e5e0d6] bg-[#fcfbf9] px-5 text-center">
            <div className="flex h-14 w-14 items-center justify-center border border-[#e9dfce] bg-[#f7f2e9] font-serif text-2xl text-[#a17d43]">
              %
            </div>

            <h3 className="mt-5 font-serif text-xl text-[#29251f]">
              No Promotions Yet
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-[#928a7d]">
              Your promotional campaigns will appear here once promotion
              management is configured.
            </p>

            <span className="mt-5 border border-[#e9e4da] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a17d43]">
              Coming Soon
            </span>
          </div>
        </section>

        {/* FOOTER */}
        <p className="mt-6 text-center text-[10px] tracking-wider text-[#a49b8e]">
          ELARVYN · FINE JEWELLERY HOUSE
        </p>

      </div>
    </main>
  );
}
