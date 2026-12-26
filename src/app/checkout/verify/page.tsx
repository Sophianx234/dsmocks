import { redirect } from "next/navigation";

interface CheckoutVerifyPageProps {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}

export default async function CheckoutVerifyPage({
  searchParams,
}: CheckoutVerifyPageProps) {
  const params = await searchParams;
  const reference = params.reference?.trim() || params.trxref?.trim() || "";
  const query = new URLSearchParams();

  if (reference) {
    query.set("reference", reference);
  }
  if (params.trxref?.trim()) {
    query.set("trxref", params.trxref.trim());
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";
  redirect(`/checkout/success${suffix}`);
}
