import InfoPageLayout from "@/components/store/InfoPageLayout";

export default function OurStoryPage() {
  return (
    <InfoPageLayout
      eyebrow="THE HOUSE OF ELARVYN"
      title="Our Story"
      description="A celebration of individuality, timeless design and enduring elegance."
    >
      <div className="mx-auto max-w-5xl">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="flex min-h-[360px] items-center justify-center bg-[#211912] p-10 text-center text-[#e7d1a9] sm:min-h-[480px]">
            <div>
              <span className="text-[12px] tracking-[0.3em]">
                ELARVYN
              </span>
              <h2 className="mt-5 font-serif text-4xl sm:text-5xl">
                Timeless by Design.
              </h2>
              <p className="mt-4 text-[12px] tracking-[0.2em]">
                ETERNAL BY NATURE.
              </p>
            </div>
          </div>

          <div>
            <p className="text-[12px] font-semibold tracking-[0.2em] text-[#a9824e]">
              OUR BEGINNING
            </p>

            <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
              Jewellery that becomes part of your story.
            </h2>

            <p className="mt-6 text-sm leading-8 text-[#71675c]">
              ELARVYN is a fine jewellery house built around the belief
              that true elegance never needs to be loud. It lives in
              thoughtful details, meaningful design and the confidence
              to express individuality.
            </p>

            <p className="mt-5 text-sm leading-8 text-[#71675c]">
              Our design philosophy brings together contemporary
              sensibility and timeless inspiration, creating jewellery
              intended to be treasured beyond a moment.
            </p>

            <p className="mt-5 text-sm leading-8 text-[#71675c]">
              Every creation is an expression of beauty, identity
              and personal meaning.
            </p>
          </div>
        </div>

        <div className="mt-16 border-y border-[#d9cbb7] py-12 text-center">
          <p className="text-[12px] tracking-[0.2em] text-[#a9824e]">
            OUR SIGNATURE
          </p>

          <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
            Timeless by Design. Eternal by Nature.
          </h2>
        </div>
      </div>
    </InfoPageLayout>
  );
}