import InfoPageLayout from "@/components/store/InfoPageLayout";

const policies = [
  {
    title: "1. INFORMATION WE COLLECT",
    text: "Depending on how you use our website, information may include your name, email address, phone number, billing and shipping address, order information and details you provide when contacting customer support.",
  },
  {
    title: "2. HOW WE USE YOUR INFORMATION",
    text: "Information may be used to process orders, provide customer support, manage your account, communicate order updates, improve website functionality and meet applicable legal obligations.",
  },
  {
    title: "3. PAYMENT INFORMATION",
    text: "Payments may be processed through third-party payment providers. Sensitive payment credentials should be handled by the relevant payment provider and not stored directly by the website unless appropriately authorized and secured.",
  },
  {
    title: "4. COOKIES & TECHNOLOGIES",
    text: "The website may use cookies or similar technologies for essential functionality, preferences, analytics and performance. You can manage cookies through your browser settings where available.",
  },
  {
    title: "5. SHARING OF INFORMATION",
    text: "Information may be shared with service providers involved in payment processing, delivery, hosting, customer support and other necessary business operations, subject to applicable safeguards.",
  },
  {
    title: "6. DATA SECURITY",
    text: "We use appropriate technical and organizational measures intended to protect personal information. However, no method of online transmission or storage can be guaranteed to be completely secure.",
  },
  {
    title: "7. YOUR RIGHTS",
    text: "Subject to applicable law, you may request access to, correction of or deletion of your personal information, or raise concerns about how it is handled.",
  },
  {
    title: "8. CONTACT",
    text: "For privacy-related questions or requests, contact the privacy team using the official contact details published on this website.",
  },
];

export default function PrivacyPage() {
  return (
    <InfoPageLayout
      eyebrow="YOUR PRIVACY MATTERS"
      title="Privacy Policy"
      description="How information may be collected, used and protected when you interact with ELARVYN."
    >
      <div className="mx-auto max-w-4xl">
        <p className="mb-10 text-sm leading-7 text-[#71675c]">
          This is a draft privacy policy for the ELARVYN website.
          The final policy must reflect the actual technologies,
          data collection practices, service providers and legal
          requirements applicable to the business.
        </p>

        <div className="space-y-9">
          {policies.map((policy) => (
            <section
              key={policy.title}
              className="border-b border-[#ded4c7] pb-7"
            >
              <h2 className="text-[12px] font-semibold tracking-[0.16em]">
                {policy.title}
              </h2>

              <p className="mt-4 text-sm leading-8 text-[#71675c]">
                {policy.text}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-10 text-[12px] text-[#9b7847]">
          Last updated: [Insert publication date]
        </p>
      </div>
    </InfoPageLayout>
  );
}