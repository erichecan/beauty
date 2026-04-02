import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-12-18.acacia",
});

export const DEPOSIT_AMOUNT_CENTS = 2000; // $20.00 deposit

export async function createDepositCheckoutSession(params: {
  appointmentId: string;
  customerEmail: string;
  storeName: string;
  services: string[];
  successUrl: string;
  cancelUrl: string;
}) {
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    customer_email: params.customerEmail,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `Deposit – ${params.storeName}`,
            description: params.services.join(", "),
          },
          unit_amount: DEPOSIT_AMOUNT_CENTS,
        },
        quantity: 1,
      },
    ],
    metadata: {
      appointmentId: params.appointmentId,
    },
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });

  return session;
}
