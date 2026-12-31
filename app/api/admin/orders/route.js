import { adminAllowed, adminDenied, nextStatus } from '../../../../lib/admin.mjs';
import { storefrontConfig } from '../../../../lib/config.mjs';
import { database } from '../../../../lib/db.mjs';
import { errorResponse, RequestError, uuid } from '../../../../lib/orders.mjs';

export async function POST(request) {
  if (!adminAllowed(request.headers.get('authorization'))) return adminDenied();
  try {
    if (request.headers.get('origin') !== storefrontConfig().siteUrl) throw new RequestError('Invalid origin.', 403);
    const form = await request.formData();
    const id = form.get('id'), expected = form.get('expected');
    if (!uuid.test(id || '')) throw new RequestError('Order not found.', 404);
    const sql = database();
    const [order] = await sql`SELECT status, method, gateway_refunded FROM storefront_orders WHERE id=${id}`;
    const next = order && !order.gateway_refunded && nextStatus(order.status, order.method);
    if (!next || order.status !== expected) throw new RequestError('Order state changed. Refresh and try again.', 409);
    const changed = await sql`UPDATE storefront_orders SET status=${next}, updated_at=now() WHERE id=${id} AND status=${expected} AND gateway_refunded=0 RETURNING id`;
    if (!changed.length) throw new RequestError('Order state changed. Refresh and try again.', 409);
    return new Response(null, { status: 303, headers: { Location: '/admin/orders' } });
  } catch (error) { return errorResponse(error); }
}
