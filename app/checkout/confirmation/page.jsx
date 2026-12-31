import { LiveConfirmation } from '../live-checkout';
import { checkoutSettings } from '../../../lib/config.mjs';

export const metadata = { title: 'Preorder status', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default function PreorderConfirmationPage() {
  return <LiveConfirmation settings={checkoutSettings()} />;
}
