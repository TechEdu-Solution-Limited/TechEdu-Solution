// @/app/(auth)/login/page.tsx
import PaymentSuccessPage from "@/components/PaymentSuccess";
import { Suspense } from "react";

export default function PaymentSuccess() {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center">Checking your payment…</p>}>
      <PaymentSuccessPage />
    </Suspense>
  );
}
