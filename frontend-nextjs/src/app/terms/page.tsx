import InfoPageLayout from "@/components/store/InfoPageLayout";

const terms = [
  {
    title: "1. ACCEPTANCE OF TERMS",
    text: "By accessing or using the ELARVYN website, you agree to comply with these Terms & Conditions and applicable laws. If you do not agree, please do not use the website.",
  },
  {
    title: "2. WEBSITE INFORMATION",
    text: "We aim to keep product descriptions, images, prices and availability information accurate. Errors, omissions and changes may occur, and information should be confirmed before purchase.",
  },
  {
    title: "3. PRODUCT PRICING",
    text: "Prices and applicable charges will be displayed on the website or at checkout. The final amount payable should be reviewed before placing an order.",
  },
  {
    title: "4. ORDERS & ACCEPTANCE",
    text: "Submitting an order constitutes a purchase request. Order acceptance, confirmation, cancellation and fulfilment are subject to the applicable order process and availability.",
  },
  {
    title: "5. PAYMENTS",
    text: "Payments are subject to the terms and security processes of the selected payment provider. An order may not be processed until payment confirmation is received where required.",
  },
  {
    title: "6. SHIPPING & RETURNS",
    text: "Shipping, delivery, returns, exchanges and refunds are governed by the applicable Shipping & Returns policy published on the website.",
  },
  {
    title: "7. INTELLECTUAL PROPERTY",
    text: "Website content, brand assets, logos, text, graphics and other materials may be protected by intellectual property laws. They may not be copied, reproduced or used without appropriate permission.",
  },
  {
    title: "8. PROHIBITED USE",
    text: "You must not misuse the website, attempt unauthorized access, interfere with its operation or use it for unlawful activities.",
  },
  {
    title: "9. LIMITATION",
    text: "To the extent permitted by applicable law, ELARVYN will not be responsible for losses arising from unauthorized use, temporary service interruptions or circumstances beyond reasonable control.",
  },
  {
    title: "10. CHANGES TO THESE TERMS",
    text: "These terms may be updated from time to time. The revised version will be published on this page with an updated effective date.",
  },
  {
    title: "11. CONTACT",
    text: "For questions about these Terms & Conditions, please contact ELARVYN through the Contact Us page.",
  },
];

export default function TermsPage() {
  return (
    <InfoPageLayout
      eyebrow="PLEASE READ CAREFULLY"
      title="Terms & Conditions"
      description="The terms governing access to and use of the ELARVYN website."
    >
      <div className="mx-auto max-w-4xl">
        <p className="mb-10 text-sm leading-7 text-[#71675c]">
          This is a draft for website development. Before launch,
          have the final terms reviewed for your business model,
          applicable consumer protection requirements and governing law.
        </p>

        <div className="space-y-8">
          {terms.map((term) => (
            <section
              key={term.title}
              className="border-b border-[#ded4c7] pb-7"
            >
              <h2 className="text-[12px] font-semibold tracking-[0.16em]">
                {term.title}
              </h2>

              <p className="mt-4 text-sm leading-8 text-[#71675c]">
                {term.text}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-10 text-[12px] text-[#9b7847]">
          Effective date: [Insert publication date]
        </p>
      </div>
    </InfoPageLayout>
  );
}