import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { createProjectCheckoutSession } from "@/utils/payments.functions";
import { reportError } from "@/lib/error-reporter";

interface Props {
  priceId: string;
  projectId: string;
  returnUrl?: string;
  couponCode?: string;
}

export function StripeEmbeddedCheckoutForm({ priceId, projectId, returnUrl, couponCode }: Props) {
  const fetchClientSecret = async (): Promise<string> => {
    const environment = getStripeEnvironment();
    try {
      const result = await createProjectCheckoutSession({
        data: {
          priceId,
          projectId,
          returnUrl: returnUrl || `${window.location.origin}/projects/${projectId}?checkout=success`,
          environment,
          ...(couponCode ? { couponCode } : {}),
        },
      });
      if (typeof result === "string") return result;
      if ("error" in result) throw new Error(result.error);
      if (!result.clientSecret) throw new Error("Stripe returnerade ingen checkout-nyckel");
      return result.clientSecret;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Stripe checkout kunde inte startas";
      void reportError({
        message: `Stripe checkout client failed: ${message}`,
        stack: error instanceof Error ? error.stack ?? null : null,
        source: "stripe.checkout.client",
        reason: `Stripe ${environment} · project:${projectId} · price:${priceId}`,
        path: `/projects/${projectId}`,
      });
      throw error;
    }
  };

  return (
    <div id="checkout">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
