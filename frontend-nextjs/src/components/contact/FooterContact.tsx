import Link from "next/link";
import { contactConfig } from "@/config/contact";

function ContactItem({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {title === "WHATSAPP CHAT" ? (
            <svg
            viewBox="0 0 24 24"
            className="h-[22px] w-[22px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                d="M12 2.5a9.3 9.3 0 0 0-8 14l-1 4 4.1-1.1A9.3 9.3 0 1 0 12 2.5Z"
                fill="#25D366"
            />
            <path
                d="M9 7.8c-.3 0-.6.2-.8.5-.3.4-.8 1-.8 2.1 0 1.2.9 2.5 1 2.7.2.2 1.8 2.9 4.5 3.9 2.2.8 2.7.6 3.2.5.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.7-.4l-1.9-.9c-.3-.1-.5-.2-.7.2l-.9 1.1c-.2.2-.3.3-.7.1-.4-.2-1.4-.5-2.6-1.6-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.2-.7l.6-.7c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-.9-2.1c-.2-.5-.4-.5-.7-.5Z"
                fill="white"
            />
            </svg>
        ) : (
            <span className="text-lg text-[#c9a875]">
            {title === "CALL US" ? "☎" :
                title === "EMAIL SUPPORT" ? "✉" : "◇"}
            </span>
        )}
      </span>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-[0.12em] text-[#f6f1e9]">
          {title}
        </p>

        {href ? (
          <a
            href={href}
            className="mt-1 inline-block max-w-full text-xs leading-5 text-[#c9bda9] transition hover:text-white"
          >
            {description}
          </a>
        ) : (
          <p className="mt-1 text-xs leading-5 text-[#a99b8c]">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

export default function FooterContact() {
  const whatsappNumber = contactConfig.whatsapp.number.replace(/\D/g, "");
  const phoneNumber = contactConfig.phone.number.replace(/\D/g, "");
  const supportEmail = contactConfig.customerSupportEmail.email.trim();
  const businessEmail = contactConfig.businessEmail.email.trim();

  return (
    <section aria-label="Contact and customer support">
      <h3 className="mb-5 text-[12px] font-semibold tracking-[0.16em] text-[#e7d1a9]">
        CONTACT & SUPPORT
      </h3>

      <div className="space-y-5">
        {contactConfig.whatsapp.enabled && (
          <ContactItem
            title="WHATSAPP CHAT"
            description={
              whatsappNumber
                ? "Chat with us on WhatsApp"
                : "Contact details will be updated soon"
            }
            href={
              whatsappNumber
                ? `https://wa.me/${whatsappNumber}`
                : undefined
            }
          />
        )}

        {contactConfig.phone.enabled && (
          <ContactItem
            title="CALL US"
            description={
              phoneNumber
                ? contactConfig.phone.number
                : "Contact details will be updated soon"
            }
            href={phoneNumber ? `tel:${phoneNumber}` : undefined}
          />
        )}

        {contactConfig.customerSupportEmail.enabled && (
          <ContactItem
            title="EMAIL SUPPORT"
            description={
              supportEmail || "Email details will be updated soon"
            }
            href={
              supportEmail
                ? `mailto:${supportEmail}`
                : undefined
            }
          />
        )}

        {contactConfig.businessEmail.enabled && (
          <ContactItem
            title="BUSINESS ENQUIRIES"
            description={
              businessEmail || "Email details will be updated soon"
            }
            href={
              businessEmail
                ? `mailto:${businessEmail}`
                : undefined
            }
          />
        )}

        {contactConfig.liveChat.enabled && (
            <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("elarvyn:open-live-chat"))}
                className="text-left"
            >
                <ContactItem
                title="LIVE CHAT"
                description="Chat with our support team"
                />
            </button>
        )}

        <Link
            href="/contact"
            onClick={() =>
                window.scrollTo({
                top: 0,
                behavior: "smooth",
                })
            }
            className="inline-block border-b border-[#c9a875] pb-1 text-[11px] tracking-[0.12em] text-[#e7d1a9] transition hover:text-white"
        >
            MORE CONTACT DETAILS →
        </Link>
      </div>
    </section>
  );
}
