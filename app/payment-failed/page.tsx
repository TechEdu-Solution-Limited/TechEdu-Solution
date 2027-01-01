// @/app/payment-failed/page.tsx

import PaymentFailedPage from "@/components/PaymentFailed";
import { Suspense } from "react";

export default function PaymentFailed() {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center">Checking your payment…</p>}>
      <PaymentFailedPage />
    </Suspense>
  );
}
