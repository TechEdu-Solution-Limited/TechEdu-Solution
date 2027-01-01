import Link from "next/link";

// Used by the two public commercial pages while their interactive catalogue hydrates.
export default function CatalogLoadingState({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-center">
      <p role="status" className="font-semibold text-gray-800">{label}…</p>
      <p className="mt-2 text-sm text-gray-600">
        If services are taking longer to appear, you can still{" "}
        <Link href="/contact" className="font-medium text-blue-700 underline">
          contact our team
        </Link>.
      </p>
    </div>
  );
}
