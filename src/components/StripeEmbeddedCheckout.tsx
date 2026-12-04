import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { createProjectCheckoutSession, createDocumentsAddonCheckout } from "@/utils/payments.functions";
import { reportError } from "@/lib/error-reporter";

interface Props {
  priceId: string;
  projectId: string;
  returnUrl?: string;
  couponCode?: string;
  /** Checkout för det gemensamma byggtillägget i stället för projektpriset. */
  documentsAddon?: boolean;
  /** Byggliggaren: tillägget köps i samma betalning som projektet. */
  withAddon?: boolean;
}

export function StripeEmbeddedCheckoutForm({ priceId, projectId, returnUrl, couponCode, documentsAddon, withAddon }: Props) {
  const fetchClientSecret = async (): Promise<string> => {
    const environment = getStripeEnvironment();
    try {
      if (documentsAddon) {
        const addon = await createDocumentsAddonCheckout({
          data: {
            projectId,
            returnUrl: returnUrl || `${window.location.origin}/projects/${projectId}/dokument?addon=success`,
            environment,
            ...(couponCode ? { addonCode: couponCode } : {}),
          },
        });
        if ("error" in addon) throw new Error(addon.error);
        if (!addon?.clientSecret) throw new Error("Stripe returnerade ingen checkout-nyckel");
        return addon.clientSecret;
      }
      const result = await createProjectCheckoutSession({
        data: {
          priceId,
          projectId,
          returnUrl: returnUrl || `${window.location.origin}/projects/${projectId}?checkout=success`,
          environment,
          ...(couponCode ? { couponCode } : {}),
          ...(withAddon ? { withAddon: true } : {}),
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
