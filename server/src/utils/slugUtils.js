/**
 * Compose Bengali nukta pairs (ড+় -> ড়, ঢ+় -> ঢ়, য+় -> য়) since Unicode NFC
 * decomposes U+09DC/U+09DD/U+09DF due to Unicode composition exclusions.
 */
const composeBengaliNukta = (value) =>
  String(value || "")
    .replace(/\u09A1\u09BC/g, "\u09DC")
    .replace(/\u09A2\u09BC/g, "\u09DD")
    .replace(/\u09AF\u09BC/g, "\u09DF");

const decomposeBengaliNukta = (value) =>
  String(value || "")
    .replace(/\u09DC/g, "\u09A1\u09BC")
    .replace(/\u09DD/g, "\u09A2\u09BC")
    .replace(/\u09DF/g, "\u09AF\u09BC");

/**
 * SEO-friendly slug generator with Bengali and Unicode support.
 */
const slugifyText = (value) => {
  if (!value) return "";
  return composeBengaliNukta(String(value).normalize("NFC"))
    .trim()
    .toLowerCase()
    // Replace whitespace with hyphens
    .replace(/\s+/g, "-")
    // Remove unwanted punctuation/symbols but keep English, Bengali, numbers, hyphens
    .replace(/[^\u0980-\u09FFa-z0-9-]/g, "")
    // Remove consecutive hyphens
    .replace(/-+/g, "-")
    // Remove leading and trailing hyphens
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
};

/**
 * Safely decode a route identifier (handling single or double percent-encoding)
 * and normalize Unicode for consistent MongoDB lookups.
 */
const decodeRouteIdentifier = (value) => {
  let current = String(value || "").trim();
  for (let i = 0; i < 2; i += 1) {
    if (!current.includes("%")) break;
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current.trim();
};

/**
 * Build NFC/NFD and Bengali nukta composed/decomposed slug candidates so
 * Bengali/Unicode slugs match regardless of how the client or DB stored them.
 */
const buildSlugCandidates = (value) => {
  const clean = decodeRouteIdentifier(value).toLowerCase();
  if (!clean) return [];
  const nfc = clean.normalize("NFC");
  const nfd = clean.normalize("NFD");
  return Array.from(
    new Set([
      clean,
      nfc,
      nfd,
      composeBengaliNukta(nfc),
      decomposeBengaliNukta(nfc),
    ]),
  );
};

/**
 * Build a MongoDB query matching either _id (when ObjectId) or normalized slug candidates.
 */
const buildProductIdentifierQuery = (identifier) => {
  const cleanId = decodeRouteIdentifier(identifier);
  const isObjectId = Boolean(cleanId && /^[0-9a-fA-F]{24}$/.test(cleanId));
  const slugCandidates = buildSlugCandidates(cleanId);
  const slugQuery =
    slugCandidates.length > 1
      ? { slug: { $in: slugCandidates } }
      : { slug: slugCandidates[0] || "" };

  return {
    cleanId,
    isObjectId,
    slugQuery,
    query: isObjectId ? { _id: cleanId } : slugQuery,
  };
};

const buildUniqueProductSlug = async (ProductModel, title, excludeId = null) => {
  const baseSlug = slugifyText(title) || `product-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await ProductModel.findOne(query).select("_id").lean();
    if (!existing) {
      return slug;
    }
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }
};

module.exports = {
  slugifyText,
  buildUniqueProductSlug,
  decodeRouteIdentifier,
  buildSlugCandidates,
  buildProductIdentifierQuery,
};
