import { products } from '../../../catalog';
import { adminAllowed, adminDenied } from '../../../../lib/admin.mjs';
import { database } from '../../../../lib/db.mjs';
import { errorResponse } from '../../../../lib/orders.mjs';

export async function GET(request) {
  if (!adminAllowed(request.headers.get('authorization'))) return adminDenied();
  try {
    const rows = await database()`
      SELECT item->>'colour' AS colour, item->>'size' AS size, SUM((item->>'quantity')::int)::text AS quantity
      FROM storefront_orders CROSS JOIN LATERAL jsonb_array_elements(items) AS item
      WHERE status IN ('paid','processing') AND gateway_refunded=0
      GROUP BY 1,2 ORDER BY 1,2`;
    const lines = rows.map(({colour, size, quantity}) => `"${products[colour]?.name || ''}","${size}",${quantity}`);
    return new Response('\uFEFF' + ['Colour,Size,Quantity', ...lines].join('\r\n') + '\r\n', {
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="sivren-printer-quantities.csv"', 'cache-control': 'private, no-store' }
    });
  } catch (error) { return errorResponse(error); }
}
