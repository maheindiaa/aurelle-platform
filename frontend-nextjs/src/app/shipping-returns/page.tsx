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
      <div className="mx-auto w-full max-w-4xl">
        {/* Intro Card */}
        <div className="mb-5 border border-[#d9cbb7] bg-white/60 p-4 sm:mb-8 sm:p-8">
          <h2 className="font-serif text-xl leading-snug sm:text-2xl">
            A thoughtful experience, at every step.
          </h2>

          <p className="mt-2 text-[13px] leading-6 text-[#71675c] sm:mt-3 sm:text-sm sm:leading-7">
            We aim to make every purchase clear and convenient, from
            order confirmation to delivery and after-sales assistance.
          </p>
        </div>

        {/* Shipping Information */}
        <div className="space-y-5 sm:space-y-8">
          {sections.map((section, index) => (
            <section
              key={section.title}
              className="flex min-w-0 items-start gap-3 sm:gap-5"
            >
              <span className="shrink-0 pt-0.5 font-serif text-xl text-[#b99562] sm:text-2xl">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="min-w-0 flex-1 border-b border-[#ded4c7] pb-4 sm:pb-7">
                <h2 className="break-words text-xs font-semibold leading-5 tracking-[0.12em] sm:text-[13px] sm:tracking-[0.16em]">
                  {section.title}
                </h2>

                <p className="mt-2 break-words text-[13px] leading-6 text-[#71675c] sm:mt-3 sm:text-sm sm:leading-7">
                  {section.text}
                </p>
              </div>
            </section>
          ))}
        </div>

        {/* Important Notice */}
        <p className="mt-6 border-l-2 border-[#b99562] bg-white/60 p-4 text-[13px] leading-6 text-[#71675c] sm:mt-9 sm:p-5 sm:text-sm sm:leading-7">
          Please publish your final shipping timelines, return window,
          exclusions, refund rules and applicable charges here before
          accepting customer orders.
        </p>
      </div>
    </InfoPageLayout>
  );
}