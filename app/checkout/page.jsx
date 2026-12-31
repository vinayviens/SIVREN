import { LiveCheckout } from './live-checkout';
import { checkoutSettings } from '../../lib/config.mjs';

export const metadata = { title: 'Checkout', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  return <LiveCheckout settings={checkoutSettings()} />;
}
