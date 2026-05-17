import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { createProjectCheckoutSession } from "@/utils/payments.functions";

interface Props {
  priceId: string;
  projectId: string;
  returnUrl?: string;
}

export function StripeEmbeddedCheckoutForm({ priceId, projectId, returnUrl }: Props) {
  const fetchClientSecret = async (): Promise<string> => {
    const secret = await createProjectCheckoutSession({
      data: {
        priceId,
        projectId,
        returnUrl: returnUrl || `${window.location.origin}/projects/${projectId}?checkout=success`,
        environment: getStripeEnvironment(),
      },
    });
    if (!secret) throw new Error("No client secret");
    return secret;
  };

  return (
    <div id="checkout">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
