import brand from '../../shared/brand.json';

// Business details come from shared/brand.json (the one file to edit for each client).
export const BIZ = {
  ...brand,
  map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(brand.mapQuery || brand.name)}`,
  deliveryFee: 180, // used until the server answers; the server's DELIVERY_FEE is the real one
};

export const AREAS = brand.areas; // delivery areas shown in the checkout form

export const rs = n => `Rs. ${Number(n)}`;
