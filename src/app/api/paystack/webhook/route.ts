import { handlePaystackWebhookRequest } from "@/lib/paystack-server";

export async function POST(request: Request) {
  return handlePaystackWebhookRequest(request);
}
