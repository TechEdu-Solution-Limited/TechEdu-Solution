import PricingContent from "./PricingContent";
import { resolvePricingTab } from "@/lib/constants/productTypes";

type PricingSearchParams = Promise<{ tab?: string | string[] }>;

export default async function Pricing({
  searchParams,
}: {
  searchParams: PricingSearchParams;
}) {
  // Resolve the URL on the server so the pricing shell is present in the initial
  // response, rather than hiding the whole page behind a client search-param fallback.
  const { tab } = await searchParams;
  const requestedTab = Array.isArray(tab) ? tab[0] : tab;
  return <PricingContent tab={resolvePricingTab(requestedTab)} />;
}
