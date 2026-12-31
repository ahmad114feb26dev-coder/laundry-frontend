import { API_ORIGIN } from '../api/axios';

export const SERVICE_TYPE_OPTIONS = Object.freeze([
  { value: 'washing', label: 'Washing' },
  { value: 'ironing', label: 'Ironing' },
  { value: 'wash_and_iron', label: 'Wash & Iron' },
  { value: 'dry_clean', label: 'Dry Clean' },
]);

export const SERVICE_CATEGORY_OPTIONS = Object.freeze([
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'household', label: 'Household' },
]);

export const SERVICE_TYPE_LABELS = Object.freeze({
  washing: 'Washing',
  ironing: 'Ironing',
  wash_and_iron: 'Wash & Iron',
  dry_clean: 'Dry Clean',
});

export const SERVICE_CATEGORY_LABELS = Object.freeze({
  men: 'Men',
  women: 'Women',
  kids: 'Kids',
  household: 'Household',
});

export const SERVICE_TYPE_BADGE_COLORS = Object.freeze({
  washing: 'sky',
  ironing: 'amber',
  wash_and_iron: 'teal',
  dry_clean: 'indigo',
});

export const SERVICE_CATEGORY_BADGE_COLORS = Object.freeze({
  men: 'slate',
  women: 'rose',
  kids: 'emerald',
  household: 'indigo',
});

export function formatPkrPerPiece(price) {
  const num = Number(price) || 0;
  return `Rs. ${num.toLocaleString('en-PK')} / piece`;
}

export function formatPkrAmount(amount) {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-PK')}`;
}

export const PRESET_SERVICE_IMAGES = Object.freeze([
  { url: '/images/products/shirt.jpg', label: 'Shirt' },
  { url: '/images/products/pant.jpg', label: 'Pant' },
  { url: '/images/products/shalwar-kameez-women.jpg', label: 'Kameez Shalwar' },
  { url: '/images/products/dupatta.jpg', label: 'Dupatta' },
  { url: '/images/products/school-uniform.jpg', label: 'Uniform' },
  { url: '/images/products/kids-shirt.jpg', label: 'Kids Shirt' },
  { url: '/images/products/bedsheet.jpg', label: 'Bedsheet' },
  { url: '/images/products/pillow-cover.jpg', label: 'Pillow Cover' },
  { url: '/images/products/curtain.jpg', label: 'Curtain' },
  { url: '/images/products/blanket.jpg', label: 'Blanket' },
]);

const CATEGORY_FALLBACK_IMAGES = Object.freeze({
  men: '/images/products/shirt.jpg',
  women: '/images/products/shalwar-kameez-women.jpg',
  kids: '/images/products/kids-shirt.jpg',
  household: '/images/products/bedsheet.jpg',
});

export function getDefaultServiceImage(service) {
  const name = String(service?.itemName || '').toLowerCase();
  const category = String(service?.category || '').toLowerCase();

  if (name.includes('blanket') || name.includes('quilt') || name.includes('comforter') || name.includes('duvet')) {
    return '/images/products/blanket.jpg';
  }
  if (name.includes('curtain') || name.includes('drape')) {
    return '/images/products/curtain.jpg';
  }
  if (name.includes('pillow') || name.includes('cushion')) {
    return '/images/products/pillow-cover.jpg';
  }
  if (name.includes('bedsheet') || name.includes('sheet')) {
    return '/images/products/bedsheet.jpg';
  }
  if (name.includes('uniform') || name.includes('jacket')) {
    return '/images/products/school-uniform.jpg';
  }
  if (name.includes('dupatta') || name.includes('shawl') || name.includes('scarf') || name.includes('abaya')) {
    return '/images/products/dupatta.jpg';
  }
  if (name.includes('formal') || (name.includes('suit') && category === 'women') || name.includes('3-piece')) {
    return '/images/products/shalwar-kameez-women.jpg';
  }
  if (name.includes('pant') || name.includes('trouser') || name.includes('jeans') || name.includes('suit') || name.includes('waistcoat')) {
    return '/images/products/pant.jpg';
  }
  if (name.includes('kameez') || name.includes('shalwar') || name.includes('kurta')) {
    return category === 'women'
      ? '/images/products/shalwar-kameez-women.jpg'
      : '/images/products/shirt.jpg';
  }
  if (name.includes('shirt') || name.includes('polo') || name.includes('tee')) {
    return category === 'kids'
      ? '/images/products/kids-shirt.jpg'
      : '/images/products/shirt.jpg';
  }

  return CATEGORY_FALLBACK_IMAGES[category] || '/images/products/shirt.jpg';
}

export function getServiceImage(service) {
  const custom = String(service?.imageUrl || '').trim();
  if (custom) {
    if (custom.startsWith('/api/uploads/') && API_ORIGIN) {
      return `${API_ORIGIN}${custom}`;
    }
    return custom;
  }
  return getDefaultServiceImage(service);
}
