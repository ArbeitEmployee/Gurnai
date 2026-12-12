/**
 * Helper to get the canonical SEO-friendly product link.
 * Prefers slug, falls back to _id or id.
 */
export const getProductLink = (product) => {
  if (!product) return "/";
  if (typeof product === "string") {
    const normalized = product.trim();
    return normalized ? `/product/${encodeURIComponent(normalized)}` : "/";
  }
  const identifier = product.slug || product.productId || product._id || product.id;
  if (!identifier) return "/";
  return `/product/${encodeURIComponent(String(identifier).trim())}`;
};

export default getProductLink;
