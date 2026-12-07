import InfoPageLayout from "@/components/store/InfoPageLayout";

const sections = [
  {
    title: "ORDER PROCESSING",
    text: "Orders are processed after successful payment confirmation. Processing time may vary depending on product availability and order requirements.",
  },
  {
    title: "SHIPPING & DELIVERY",
    text: "Delivery availability and estimated delivery timelines depend on the destination PIN code and courier service. Applicable delivery information will be displayed during checkout.",
  },
  {
    title: "SHIPPING CHARGES",
    text: "Applicable shipping charges, if any, will be displayed before you complete your purchase.",
  },
  {
    title: "RETURNS & EXCHANGES",
    text: "Return and exchange eligibility depends on the product category and applicable return policy. Please contact customer support before sending an item back.",
  },
  {
    title: "DAMAGED OR INCORRECT ITEMS",
    text: "If you receive a damaged, defective or incorrect item, contact customer support promptly with your order details and clear photographs of the item and packaging.",
  },
  {
    title: "REFUNDS",
    text: "Approved refunds will be processed according to the applicable payment provider and refund policy. The time taken for the amount to reflect may vary.",
  },
];

export default function ShippingReturnsPage() {
  return (
    <InfoPageLayout
      eyebrow="DELIVERY & CUSTOMER ASSURANCE"
      title="Shipping & Returns"
      description="Important information about order processing, delivery, returns and refunds at ELARVYN."
    >
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 border border-[#d9cbb7] bg-white/60 p-6 sm:p-8">
          <h2 className="font-serif text-2xl">
            A thoughtful experience, at every step.
          </h2>

          <p className="mt-3 text-sm leading-7 text-[#71675c]">
            We aim to make every purchase clear and convenient, from
            order confirmation to delivery and after-sales assistance.
          </p>
        </div>

        <div className="space-y-9">
          {sections.map((section, index) => (
            <section key={section.title} className="flex gap-5">
              <span className="font-serif text-2xl text-[#b99562]">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="flex-1 border-b border-[#ded4c7] pb-7">
                <h2 className="text-xs font-semibold tracking-[0.16em]">
                  {section.title}
                </h2>

                <p className="mt-3 text-sm leading-7 text-[#71675c]">
                  {section.text}
                </p>
              </div>
            </section>
          ))}
        </div>

        <p className="mt-10 border-l-2 border-[#b99562] bg-white/60 p-5 text-sm leading-7 text-[#71675c]">
          Please publish your final shipping timelines, return window,
          exclusions, refund rules and applicable charges here before
          accepting customer orders.
        </p>
      </div>
    </InfoPageLayout>
  );
}
