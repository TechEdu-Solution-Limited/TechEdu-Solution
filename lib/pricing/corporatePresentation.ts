// Public display labels are separate from the API's billing units, tiers and amounts.
// Temporary, reviewed catalogue rules until the Admin/API support independent display fields.
export const CORPORATE_PRODUCT_TYPE = "Corporate & Business Consultancy";
export const DIAGNOSTIC_PENDING_TEXT = "Pricing and service details are being updated. Please contact us for more information.";
export const CORPORATE_ENQUIRY_HREF = "/contact#contact-form";

type ProductIdentity = {
  productType?: string;
  slug?: string;
  service?: string;
  title?: string;
};

type PricingInput = {
  model?: string;
  priceBasis?: string;
  basePrice?: number;
  subscriptionPrice?: number;
  tierType?: string;
  tiers?: readonly unknown[];
  interval?: string;
  intervalCount?: number;
};

type ProductForPresentation = ProductIdentity & { pricing?: PricingInput | null };

export type CorporatePricePresentation =
  | { kind: "amount"; prefix: "" | "From"; suffix: string }
  | { kind: "free" }
  | { kind: "enquiry"; hideDescription: boolean };

const rules = [
  { slug: "decision-leadership-workshop", titles: ["Decision Leadership Advisory & Workshops", "Decision Leadership Workshop"], prefix: "From", suffix: "per team" },
  { slug: "corporate-leadership-management-training", titles: ["Corporate Leadership & Management Training", "Corporate Leadership and Management Training"], prefix: "", suffix: "per team" },
  { slug: "board-ai-decision-briefing", titles: ["Board AI Decision Briefing"], prefix: "", suffix: "" },
  { slug: "ai-governance-implementation-sprint", titles: ["AI Governance Implementation Sprint"], prefix: "From", suffix: "per AI workflow" },
  { slug: "ai-decision-gap-diagnostic", titles: ["AI Decision Gap Diagnostic"], pending: true },
  // Additional live-card findings, grounded in the service-page wording.
  { slug: "ai-governance-training-for-organisations", titles: ["AI Governance Training for Organisations"], prefix: "From", suffix: "per team" },
  { slug: "ai-decision-gap-keynote", titles: ["Conference Keynote Speaking | The AI Decision Gap"], prefix: "From", suffix: "UK in-person keynote" },
  // The business-analysis team page does not establish a per-team or per-person amount.
  { slug: "ai-enable-ba--teams-training", titles: ["AI-Enabled Business Analysis Training for Teams"], prefix: "", suffix: "" },
] as const;

const normalized = (value?: string) => (typeof value === "string" ? value : "").trim().toLowerCase().replace(/\s+/g, " ");

function findRule(product: ProductIdentity) {
  const slug = normalized(product.slug);
  const title = normalized(product.service || product.title);
  return rules.find((rule) => slug === rule.slug) ||
    rules.find((rule) => rule.titles.some((candidate) => normalized(candidate) === title));
}

export function isDiagnosticPricePending(product: ProductIdentity): boolean {
  // Old basket snapshots store the product title, not the slug.
  if (!product || typeof product !== "object") return false;
  if (product.productType && product.productType !== CORPORATE_PRODUCT_TYPE) return false;
  const rule = findRule(product);
  return rule !== undefined && "pending" in rule;
}

/** No price amount, billing basis, quantity, or duration is changed here. */
export function getCorporatePricePresentation(product: ProductForPresentation): CorporatePricePresentation | null {
  if (product.productType !== CORPORATE_PRODUCT_TYPE) return null;

  if (isDiagnosticPricePending(product)) {
    return { kind: "enquiry", hideDescription: true };
  }

  const pricing = product.pricing;
  const rule = findRule(product);
  const tiered = pricing?.priceBasis === "per_unit" || pricing?.model === "per_unit";
  const validFlatOneTime = pricing?.model === "one_time" && !tiered &&
    (pricing.priceBasis === "flat" || (!pricing.priceBasis && !pricing.tiers?.length)) &&
    typeof pricing.basePrice === "number" && Number.isFinite(pricing.basePrice) &&
    pricing.basePrice >= 0;

  if (rule && !("pending" in rule)) {
    // Do not attach a fixed-fee label to an unexpected recurring or quantity-based billing model.
    if (!validFlatOneTime) return { kind: "enquiry", hideDescription: false };
    return { kind: "amount", prefix: rule.prefix, suffix: rule.suffix };
  }

  if (!pricing) return { kind: "enquiry", hideDescription: false };
  if (pricing.model === "free") return { kind: "free" };
  if (pricing.model === "subscription") {
    const count = Math.max(1, pricing.intervalCount || 1);
    const interval = pricing.interval || "month";
    const cadence = count === 1 ? interval : `${count} ${interval}s`;
    return { kind: "amount", prefix: "", suffix: `/ ${cadence}` };
  }
  if (tiered) {
    // The existing displayed amount is a team total, not an individual unit price.
    return { kind: "amount", prefix: "", suffix: pricing.tierType === "stairstep" ? "flat band total" : "team total" };
  }
  if (validFlatOneTime) {
    // Unknown fixed corporate services must not automatically imply price per person.
    return { kind: "amount", prefix: "", suffix: "" };
  }
  return { kind: "enquiry", hideDescription: false };
}

export function formatCorporatePriceAmount(amount: number, currency: string): string {
  // Use the actual API-derived numeric display amount, never a replacement tariff.
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toLocaleString("en-GB")}`;
  }
}
