import { database } from '../../../../lib/db.mjs';
import { applyPayment, errorResponse, razorpay, readJson, RequestError, signatureMatches } from '../../../../lib/orders.mjs';

export async function POST(request) {
  try {
    const { raw, json } = await readJson(request, 65000);
    if (!signatureMatches(raw, request.headers.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET)) {
      throw new RequestError('Invalid webhook signature.', 401);
    }
    if (['payment.captured', 'order.paid', 'refund.processed'].includes(json?.event)) {
      const id = json.payload?.payment?.entity?.id || json.payload?.refund?.entity?.payment_id;
      if (!/^pay_[a-z0-9]+$/i.test(id || '')) throw new RequestError('Invalid payment event.');
      const payment = await razorpay(`/payments/${id}`);
      const [order] = await database()`SELECT * FROM storefront_orders WHERE gateway_order=${payment.order_id || ''}`;
      if (order) await applyPayment(order, payment);
    }
    return new Response(null, { status: 204 });
  } catch (error) { return errorResponse(error); }
}
