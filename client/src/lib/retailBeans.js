/**
 * Retail whole-bean offerings sold in store and for pickup.
 * Keep copy launch-ready (present tense) — no "coming soon" / "launching" language.
 */
export const RETAIL_YIRGACHEFFE = {
  id: "ethiopian-yirgacheffe-retail",
  name: "Ethiopian Yirgacheffe",
  tagline: "Whole Beans · Single Origin",
  fullTitle:
    "Ethiopian Yirgacheffe Whole Coffee Beans — Single Origin Arabica",
  description:
    "Ethiopian Yirgacheffe. Bright, with floral jasmine, citrus and bergamot, and fruit notes of blueberry and peach. Sold as whole beans.",
  shortDescription:
    "Whole beans — bright single-origin Arabica with floral jasmine, citrus, bergamot, and soft fruit notes.",
  origin: "Yirgacheffe, Ethiopia",
  roastLevel: "Medium",
  bagSize: "12 oz",
  form: "Whole bean",
  price: 17.53,
  currency: "USD",
  inStoreOnly: true,
  image: "/images/products/single-origin/ethiopia-yirgacheffe.jpeg",
  flavorNotes: ["Jasmine", "Bergamot", "Citrus", "Blueberry", "Peach"],
  highlights: [
    { label: "Form", value: "Whole bean" },
    { label: "Size", value: "12 oz" },
    { label: "Roast", value: "Medium" },
    { label: "Price", value: "$17.53" },
  ],
};

export const RETAIL_BEANS = [RETAIL_YIRGACHEFFE];

export function formatRetailPrice(price, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Overlay launch-ready retail fields onto API products that match known SKUs.
 * Ensures shop UI stays correct even if the DB hasn't been re-seeded yet.
 */
export function applyRetailBeanOverrides(products = []) {
  return products.map((product) => {
    const name = (product.name || "").toLowerCase();
    if (!name.includes("yirgacheffe")) return product;

    return {
      ...product,
      name: RETAIL_YIRGACHEFFE.name,
      description: RETAIL_YIRGACHEFFE.description,
      origin: RETAIL_YIRGACHEFFE.origin,
      roastLevel: RETAIL_YIRGACHEFFE.roastLevel,
      flavorNotes: RETAIL_YIRGACHEFFE.flavorNotes,
      price: RETAIL_YIRGACHEFFE.price,
      currency: RETAIL_YIRGACHEFFE.currency,
      priceUnknown: false,
      comingSoon: false,
      inStock: true,
      inStoreOnly: true,
      bagSize: RETAIL_YIRGACHEFFE.bagSize,
      imageComingSoon: false,
      images: [RETAIL_YIRGACHEFFE.image],
    };
  });
}

/** Cart line for a pickup bag. `offer` is the `pickup` part of GET /api/shipping. */
export function pickupBagCartLine(offer, quantity = 1) {
  return {
    _id: offer.productId,
    cartKey: offer.productId,
    itemType: "product",
    name: offer.name,
    price: offer.price,
    currency: RETAIL_YIRGACHEFFE.currency,
    image: RETAIL_YIRGACHEFFE.image,
    quantity: Math.min(offer.maxBags, Math.max(1, Number(quantity) || 1)),
    maxQuantity: offer.maxBags,
  };
}

/** Menu page category that holds the bags sold for pickup. */
export const ROASTED_BEANS_SECTION = "Roasted Beans";

/** The pickup bag shaped like a menu item, so the Menu page can list it. */
export function pickupBagMenuItem(offer) {
  return {
    ...pickupBagCartLine(offer),
    section: ROASTED_BEANS_SECTION,
    description: `${RETAIL_YIRGACHEFFE.roastLevel} roast. ${RETAIL_YIRGACHEFFE.shortDescription}`,
    available: true,
    onlineOrderable: true,
  };
}

/** Same rule as the server: bags of whole beans are not taxed. */
export function isWholeBeanLine(line) {
  return line?.itemType === "product" && /yirgacheffe/i.test(line?.name || "");
}

/** Cents that sales tax applies to: every line except whole-bean bags. */
export function taxableSubtotalCents(lines) {
  return (lines || []).reduce((sum, line) => {
    if (isWholeBeanLine(line)) return sum;
    const unit = Math.round(
      (Number(line.price || 0) + Number(line.modifierTotal || 0)) * 100,
    );
    return sum + unit * Math.max(1, Number(line.quantity) || 1);
  }, 0);
}

/**
 * Bring saved bag lines up to date with the current offer (price, stock limit).
 * Drops them when bags are not sold for pickup right now.
 */
export function syncPickupBags(lines, offer) {
  return lines
    .filter((line) => line.itemType !== "product" || (offer?.enabled && isWholeBeanLine(line)))
    .map((line) =>
      isWholeBeanLine(line) ? pickupBagCartLine(offer, line.quantity) : line,
    );
}
