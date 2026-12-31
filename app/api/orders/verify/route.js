import { applyPayment, authorisedOrder, errorResponse, publicOrder, razorpay, readJson, RequestError, signatureMatches } from '../../../../lib/orders.mjs';

export async function POST(request) {
  try {
    const { json } = await readJson(request);
    const order = await authorisedOrder(json?.id, request.headers.get('x-order-access'));
    const paymentId = json?.razorpay_payment_id;
    if (!/^pay_[a-z0-9]+$/i.test(paymentId || '') || json?.razorpay_order_id !== order.gateway_order ||
      !signatureMatches(`${order.gateway_order}|${paymentId}`, json?.razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
      throw new RequestError('Payment verification failed.');
    }
    await applyPayment(order, await razorpay(`/payments/${paymentId}`));
    return Response.json(publicOrder(await authorisedOrder(json.id, request.headers.get('x-order-access'))));
  } catch (error) { return errorResponse(error); }
}
