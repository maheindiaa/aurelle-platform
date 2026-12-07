import InfoPageLayout from "@/components/store/InfoPageLayout";

const faqGroups = [
  {
    title: "ORDERS & PAYMENTS",
    questions: [
      {
        q: "How can I place an order?",
        a: "Browse our collections, select your preferred jewellery piece, choose the available options and add it to your cart. Proceed to checkout to complete your order.",
      },
      {
        q: "Which payment methods are accepted?",
        a: "Available payment methods will be displayed during checkout. Please refer to the payment options shown at the time of purchase.",
      },
      {
        q: "Can I modify or cancel my order?",
        a: "Please contact our customer support as soon as possible. Modification or cancellation depends on the current order processing status.",
      },
    ],
  },
  {
    title: "SHIPPING & DELIVERY",
    questions: [
      {
        q: "How can I track my order?",
        a: "Use the Order Tracking page and enter the required order details. Tracking availability depends on the order tracking service.",
      },
      {
        q: "Do you deliver across India?",
        a: "Delivery availability depends on the serviceable PIN code. Enter your delivery PIN code during checkout to check availability.",
      },
    ],
  },
  {
    title: "PRODUCTS & JEWELLERY CARE",
    questions: [
      {
        q: "How should I care for my jewellery?",
        a: "Keep jewellery away from perfumes, chemicals and moisture. Store each piece separately in a clean, dry jewellery box.",
      },
      {
        q: "Are product images accurate?",
        a: "We aim to represent each creation as accurately as possible. Slight variations in appearance may occur due to lighting and screen settings.",
      },
      {
        q: "Where can I find jewellery care instructions?",
        a: "Visit our Jewellery Care page for storage, cleaning and maintenance guidance.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <InfoPageLayout
      eyebrow="HELP & GUIDANCE"
      title="Frequently Asked Questions"
      description="Find answers to common questions about orders, payments, delivery and caring for your jewellery."
    >
      <div className="mx-auto max-w-4xl space-y-12">
        {faqGroups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-5 border-b border-[#d9cbb7] pb-3 text-[12px] font-semibold tracking-[0.2em] text-[#a9824e]">
              {group.title}
            </h2>

            <div className="space-y-3">
              {group.questions.map((item) => (
                <details
                  key={item.q}
                  className="group border-b border-[#ded4c7] py-4"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-serif text-lg sm:text-xl">
                    {item.q}
                    <span className="text-xl text-[#a9824e] group-open:rotate-45">
                      +
                    </span>
                  </summary>

                  <p className="max-w-3xl pt-4 text-sm leading-7 text-[#71675c]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </InfoPageLayout>
  );
}