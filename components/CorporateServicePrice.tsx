import type { CorporatePricePresentation } from "@/lib/pricing/corporatePresentation";
import { formatCorporatePriceAmount } from "@/lib/pricing/corporatePresentation";

interface Props {
  presentation: CorporatePricePresentation;
  amount: number;
  originalAmount: number;
  discount: number;
  currency: string;
}

export default function CorporateServicePrice({ presentation, amount, originalAmount, discount, currency }: Props) {
  if (presentation.kind === "enquiry") {
    return <span className="text-sm font-semibold text-gray-700">Contact us for pricing</span>;
  }
  if (presentation.kind === "free") {
    return <span className="text-lg font-bold text-green-600">Free</span>;
  }
  return (
    <div className="flex flex-col gap-1">
      {discount > 0 && (
        <span className="text-sm text-gray-400 line-through">{formatCorporatePriceAmount(originalAmount, currency)}</span>
      )}
      <span className="flex flex-wrap items-baseline gap-x-1 text-lg font-bold text-blue-600">
        {presentation.prefix && <span className="text-sm">{presentation.prefix}</span>}
        <span>{formatCorporatePriceAmount(amount, currency)}</span>
        {presentation.suffix && <span className="text-sm font-medium text-gray-700">{presentation.suffix}</span>}
      </span>
    </div>
  );
}
