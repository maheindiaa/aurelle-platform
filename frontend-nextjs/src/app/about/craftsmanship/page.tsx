import InfoPageLayout from "@/components/store/InfoPageLayout";

const stages = [
  {
    number: "01",
    title: "DESIGN & INSPIRATION",
    description:
      "Every creation begins with an idea, shaped by proportion, detail, form and an appreciation for timeless aesthetics.",
  },
  {
    number: "02",
    title: "MATERIAL SELECTION",
    description:
      "Materials and components should be selected according to the design, product specifications and quality requirements.",
  },
  {
    number: "03",
    title: "MAKING & FINISHING",
    description:
      "Careful making, finishing and attention to detail help bring the intended design to life.",
  },
  {
    number: "04",
    title: "QUALITY REVIEW",
    description:
      "Finished pieces should be reviewed against applicable product specifications before being presented to customers.",
  },
];

export default function CraftsmanshipPage() {
  return (
    <InfoPageLayout
      eyebrow="THE ART OF DETAIL"
      title="Craftsmanship"
      description="An appreciation for thoughtful design, careful finishing and the details that make a creation meaningful."
    >
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-serif text-3xl sm:text-4xl">
            Beauty lives in the details.
          </h2>

          <p className="mt-5 text-sm leading-8 text-[#71675c]">
            Craftsmanship is more than appearance. It is the thought,
            precision and care behind every detail. At ELARVYN, we
            believe that a beautiful design deserves equally thoughtful
            execution.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2">
          {stages.map((stage) => (
            <article
              key={stage.number}
              className="border border-[#ded4c7] bg-white/60 p-7 sm:p-9"
            >
              <span className="font-serif text-3xl text-[#b99562]">
                {stage.number}
              </span>

              <h3 className="mt-5 text-[12px] font-semibold tracking-[0.16em]">
                {stage.title}
              </h3>

              <p className="mt-4 text-sm leading-7 text-[#71675c]">
                {stage.description}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-14 bg-[#211912] px-6 py-12 text-center text-[#f6f1e9] sm:px-12">
          <p className="text-[12px] tracking-[0.2em] text-[#c9a875]">
            THE ELARVYN STANDARD
          </p>

          <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
            Thoughtfully made. Meaningfully treasured.
          </h2>
        </div>
      </div>
    </InfoPageLayout>
  );
}