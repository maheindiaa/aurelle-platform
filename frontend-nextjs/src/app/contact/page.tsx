import Link from "next/link";
import InfoPageLayout from "@/components/store/InfoPageLayout";

const contactDetails = [
  {
    title: "CUSTOMER SUPPORT",
    description: "For orders, products and general enquiries.",
    value: "support@elarvyn.com",
    href: "mailto:support@elarvyn.com",
  },
  {
    title: "BUSINESS ENQUIRIES",
    description: "For collaborations and business opportunities.",
    value: "business@elarvyn.com",
    href: "mailto:business@elarvyn.com",
  },
];

export default function ContactPage() {
  return (
    <InfoPageLayout
      eyebrow="WE ARE HERE FOR YOU"
      title="Contact Us"
      description="Every detail matters. Our team is here to assist you with your ELARVYN experience."
    >
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.2em] text-[#a9824e]">
            GET IN TOUCH
          </p>

          <h2 className="mt-3 font-serif text-3xl sm:text-4xl">
            We would love to hear from you.
          </h2>

          <p className="mt-5 text-sm leading-7 text-[#71675c]">
            Whether you need assistance with an order, want to know more
            about a creation, or simply wish to connect with our House,
            please reach out to us.
          </p>

          <div className="mt-8 space-y-7">
            {contactDetails.map((item) => (
              <div key={item.title} className="border-b border-[#ded4c7] pb-6">
                <h3 className="text-[12px] font-semibold tracking-[0.16em] text-[#9b7847]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-[#71675c]">
                  {item.description}
                </p>

                <a
                  href={item.href}
                  className="mt-3 inline-block text-sm underline underline-offset-4 hover:text-[#a9824e]"
                >
                  {item.value}
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/70 p-7 sm:p-10">
          <p className="text-[12px] font-semibold tracking-[0.2em] text-[#a9824e]">
            CUSTOMER CARE
          </p>

          <h2 className="mt-3 font-serif text-3xl">
            How can we help?
          </h2>

          <p className="mt-4 text-sm leading-7 text-[#71675c]">
            For order-related assistance, keep your order number ready.
            This helps our team assist you more efficiently.
          </p>

          <Link
            href="/account/orders"
            className="mt-7 inline-flex border border-[#b99562] bg-[#b99562] px-6 py-3 text-[12px] font-semibold tracking-[0.12em] text-[#17120e] transition hover:bg-transparent"
          >
            TRACK YOUR ORDER →
          </Link>

          <div className="mt-10 border-t border-[#ded4c7] pt-6">
            <h3 className="font-serif text-xl">The ELARVYN Promise</h3>
            <p className="mt-3 text-sm leading-7 text-[#71675c]">
              Thoughtful assistance, personal attention and care
              throughout your jewellery journey.
            </p>
          </div>
        </div>
      </div>
    </InfoPageLayout>
  );
}