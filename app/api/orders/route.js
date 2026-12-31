import { storefrontConfig } from '../../../lib/config.mjs';
import { authorisedOrder, createOrder, errorResponse, publicOrder, readJson, RequestError, validateCheckout } from '../../../lib/orders.mjs';

export async function POST(request) {
  try {
    const config = storefrontConfig();
    if (!config.open) throw new RequestError('Preorders are currently closed.', 503);
    if (request.headers.get('origin') !== config.siteUrl) throw new RequestError('Invalid origin.', 403);
    const { json } = await readJson(request);
    const order = validateCheckout(json, config);
    const gatewayOrder = await createOrder(order);
    return Response.json({
      id: order.id, gatewayOrder, amount: order.subtotal + order.shipping,
      keyId: process.env.RAZORPAY_KEY_ID, currency: 'INR'
    });
  } catch (error) { return errorResponse(error); }
}

export async function GET(request) {
  try {
    const id = new URL(request.url).searchParams.get('id');
    const order = await authorisedOrder(id, request.headers.get('x-order-access'));
    return Response.json(publicOrder(order), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return errorResponse(error); }
}
