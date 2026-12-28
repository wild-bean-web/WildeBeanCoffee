import { BAG_PRICE_USD } from "./shipping.js";

/** The only bag sold online today: 12 oz, medium roast, whole bean (never ground). */
export const PICKUP_BAG_NAME = "Ethiopian Yirgacheffe Whole Beans (12 oz)";
/** Same price as the register. */
export const PICKUP_BAG_PRICE_USD = BAG_PRICE_USD;
export const MAX_PICKUP_BAGS = 6;

/** Bags of whole beans are not taxed. Everything else on a pickup order is. */
export function isWholeBeanLine(item) {
  return item?.itemType === "product" && /yirgacheffe/i.test(item?.name || "");
}

/** Pre-tax cents that sales tax applies to (all lines except whole-bean bags). */
export function taxableSubtotalCents(items) {
  let cents = 0;
  for (const item of items || []) {
    if (isWholeBeanLine(item)) continue;
    const unit = Math.round(Number(item.price) * 100);
    cents += unit * Math.max(1, Number(item.quantity ?? 1));
  }
  return cents;
}
