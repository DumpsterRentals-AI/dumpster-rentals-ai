export type CheckoutRequestInput = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  deliveryDate: string;
  placementNotes?: string;
  zipCode: string;
  wasteTypes: string[];
  sizeYards?: number;
  quotedPrice?: number;
  projectType?: string;
};

export const buildCheckoutRequestMessage = (input: CheckoutRequestInput) => {
  const price = typeof input.quotedPrice === "number" ? `$${Math.round(input.quotedPrice)} starting price` : "pricing pending";
  const size = input.sizeYards ? `${input.sizeYards}-yard dumpster` : "size pending";

  return [
    "Checkout request",
    `Customer: ${input.customerName}`,
    `Phone: ${input.customerPhone}`,
    `Email: ${input.customerEmail}`,
    `Address: ${input.address}`,
    `Zip: ${input.zipCode}`,
    `Waste: ${input.wasteTypes.join(", ")}`,
    `Project type: ${input.projectType || "not specified"}`,
    `Requested size: ${size}`,
    `Quote: ${price}`,
    `Delivery date: ${input.deliveryDate}`,
    `Placement notes: ${input.placementNotes?.trim() || "none"}`,
  ].join("\n");
};

export const isCheckoutRequestReady = (input: CheckoutRequestInput) =>
  input.customerName.trim().length > 1 &&
  /^\S+@\S+\.\S+$/.test(input.customerEmail.trim()) &&
  input.customerPhone.trim().length >= 7 &&
  input.address.trim().length > 5 &&
  /^\d{5}$/.test(input.zipCode) &&
  input.deliveryDate.trim().length > 0 &&
  input.wasteTypes.length > 0;
