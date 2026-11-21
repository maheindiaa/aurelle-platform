export type AdminQuickAction = {
  label: string;
  href: string;
  icon: string;
};

export const primaryActions: AdminQuickAction[] = [
  {
    label: "Add Product",
    href: "/admin/products",
    icon: "＋",
  },
  {
    label: "Manage Orders",
    href: "/admin/orders",
    icon: "▤",
  },
  {
    label: "Update Stock",
    href: "/admin/inventory",
    icon: "◇",
  },
];

export const secondaryActions: AdminQuickAction[] = [
  {
    label: "Create Coupon",
    href: "/admin/coupons",
    icon: "%",
  },
  {
    label: "Homepage Banner",
    href: "/admin/campaigns",
    icon: "▧",
  },
  {
    label: "View Reports",
    href: "/admin/analytics",
    icon: "↗",
  },
];
