import InfoPageLayout from "@/components/store/InfoPageLayout";

const values = [
  {
    title: "TIMELESS DESIGN",
    description:
      "We appreciate forms and details that remain beautiful beyond changing trends.",
  },
  {
    title: "INDIVIDUALITY",
    description:
      "Jewellery is personal. Every individual should feel free to express their own style.",
  },
  {
    title: "THOUGHTFUL DETAILS",
    description:
      "Meaningful design begins with attention to the small details that shape the whole.",
  },
  {
    title: "ENDURING ELEGANCE",
    description:
      "We believe elegance is found in balance, simplicity and confidence.",
  },
];

export default function PhilosophyPage() {
  return (
    <InfoPageLayout
      eyebrow="WHAT WE BELIEVE"
      title="Our Philosophy"
      description="A point of view shaped by timeless beauty, individuality and thoughtful design."
    >
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-serif text-3xl leading-relaxed sm:text-4xl">
            “True elegance is not defined by a moment. It is defined by what lasts.”
          </p>
        </div>

        <div className="mt-14 grid gap-px bg-[#d9cbb7] sm:grid-cols-2">
          {values.map((value, index) => (
            <article
              key={value.title}
              className="bg-[#f6f1e9] p-8 sm:p-10"
            >
              <span className="font-serif text-3xl text-[#b99562]">
                0{index + 1}
              </span>

              <h2 className="mt-5 text-[12px] font-semibold tracking-[0.18em]">
                {value.title}
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#71675c]">
                {value.description}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-14 text-center">
          <p className="text-[12px] font-semibold tracking-[0.2em] text-[#a9824e]">
            ELARVYN
          </p>

          <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
            Timeless by Design. Eternal by Nature.
          </h2>
        </div>
      </div>
    </InfoPageLayout>
  );
}