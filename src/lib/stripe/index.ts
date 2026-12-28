import Stripe from "stripe";
import { getAppOrigin } from "@/lib/app-url";

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY environment variable is not set");
    }
    stripeInstance = new Stripe(secretKey, {
      typescript: true,
    });
  }
  return stripeInstance;
}

export function getStripeCheckoutUrls() {
  const origin = getAppOrigin();

  return {
    successUrl: `${origin}/register/success?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}/register/cancelled`,
  } as const;
}

export const STRIPE_CONFIG = {
  currency: "usd",
} as const;
