import { Product } from "../models/index.js";
import { isBeanPickupEnabled } from "../config/featureFlags.js";
import {
  MAX_PICKUP_BAGS,
  PICKUP_BAG_NAME,
  PICKUP_BAG_PRICE_USD,
  isWholeBeanLine,
} from "../config/retailBeans.js";

const UNAVAILABLE =
  "Ethiopian Yirgacheffe bags are not available for pickup right now. Please remove them from your cart to complete your order.";

function bagsAvailable(product) {
  if (!product || product.inStock === false) return 0;
  const stock =
    typeof product.inventory === "number" ? product.inventory : MAX_PICKUP_BAGS;
  return Math.max(0, Math.min(MAX_PICKUP_BAGS, stock));
}

/** What the shop and the cart need to sell the bag for pickup. */
export async function getBeanPickupOffer() {
  const product = isBeanPickupEnabled()
    ? await Product.findOne({ active: true, name: /yirgacheffe/i }).lean()
    : null;
  const maxBags = bagsAvailable(product);
  if (maxBags < 1) return { enabled: false };
  return {
    enabled: true,
    productId: String(product._id),
    name: PICKUP_BAG_NAME,
    price: PICKUP_BAG_PRICE_USD,
    maxBags,
  };
}

/**
 * Check the product lines of a pickup order before payment starts.
 * Only the Yirgacheffe bag is sold, at the store price, while it is in stock.
 * @returns {Promise<{ ok: true } | { ok: false, status: number, message: string }>}
 */
export async function checkPickupBeans(items) {
  const lines = (Array.isArray(items) ? items : []).filter(
    (item) => item?.itemType === "product",
  );
  if (lines.length === 0) return { ok: true };

  const offer = await getBeanPickupOffer();
  if (!offer.enabled) return { ok: false, status: 400, message: UNAVAILABLE };

  let bags = 0;
  for (const line of lines) {
    if (!isWholeBeanLine(line) || String(line.itemId) !== offer.productId) {
      return {
        ok: false,
        status: 400,
        message: `"${line.name || "This item"}" is not sold online. Please remove it from your cart to complete your order.`,
      };
    }
    if (Math.round(Number(line.price) * 100) !== Math.round(offer.price * 100)) {
      return {
        ok: false,
        status: 400,
        message: "The bag price has changed. Please refresh your cart and try again.",
      };
    }
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, status: 400, message: "Bag quantity must be a whole number." };
    }
    bags += quantity;
  }
  if (bags > offer.maxBags) {
    return {
      ok: false,
      status: 400,
      message: `You can order up to ${offer.maxBags} bag${offer.maxBags === 1 ? "" : "s"} for pickup right now.`,
    };
  }
  return { ok: true };
}
