export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterGroup {
  title: string;
  links: FooterLink[];
}

export const footerGroups: FooterGroup[] = [
  {
    title: "EXPLORE",
    links: [
      { label: "All Jewellery", href: "/products" },
      { label: "Rings", href: "/products?category=Rings" },
      { label: "Necklaces", href: "/products?category=Necklaces" },
      { label: "Earrings", href: "/products?category=Earrings" },
      { label: "Collections", href: "/collections" },
      { label: "New Arrivals", href: "/#new-arrivals" },
    ],
  },
  {
    title: "CLIENT CARE",
    links: [
      { label: "Contact Us", href: "/contact" },
      { label: "FAQs", href: "/faq" },
      { label: "Shipping & Returns", href: "/shipping-returns" },
      { label: "Order Tracking", href: "/track-order" },
      { label: "Jewellery Care", href: "/jewellery-care" },
    ],
  },
  {
    title: "THE HOUSE",
    links: [
      { label: "Our Story", href: "/about/our-story" },
      { label: "Craftsmanship", href: "/about/craftsmanship" },
      { label: "Our Philosophy", href: "/about/philosophy" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
];
