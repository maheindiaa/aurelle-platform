export type Address = {
  id: number;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  landmark?: string;
  city: string;
  state: string;
  postal_code: string;
  address_type: "Home" | "Office" | "Other";
  is_default: boolean;
};

export type ContactDetails = {
  fullName: string;
  phone: string;
  email: string;
};

export type DeliveryOptionValue = "standard" | "express";
