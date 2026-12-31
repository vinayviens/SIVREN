export const products = {
  'soft-sage': { name: 'Soft Sage', swatch: '#89917a', backdrop: '#e5c9be' },
  'washed-black': { name: 'Washed Charcoal', swatch: '#393a37', backdrop: '#c9dce1' },
  'chalk-white': { name: 'Bone White', swatch: '#eee7d9', backdrop: '#aaa9be' },
  'dusty-taupe': { name: 'Dusty Taupe', swatch: '#9d8878', backdrop: '#cdd7bd' },
  'slate': { name: 'Slate', swatch: '#767f81', backdrop: '#e8d5b5' }
};

export const unitPrice = Number(process.env.NEXT_PUBLIC_TEE_PRICE_INR || 1199);
export const formatPrice = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
}).format(amount);
export const price = formatPrice(unitPrice);
export const sizes = ['S', 'M', 'L', 'XL'];
