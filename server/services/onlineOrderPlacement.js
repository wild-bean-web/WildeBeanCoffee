import mongoose from "mongoose";
import { Order, Location, MenuItem, HostedCheckoutDraft } from "../models/index.js";
import {
  applyLoyaltyRedeemToItems,
  assertUserHasFullStampCard,
  processLoyaltyAfterPaidOrder,
} from "./loyalty.js";
import {
  isBeanStampsEnabled,
  isAdminOrderCompEnabled,
  isBeanShippingEnabled,
} from "../config/featureFlags.js";
import { MAX_SHIP_BAGS, validateShippingAddress } from "../config/shipping.js";
import { isWholeBeanLine, taxableSubtotalCents } from "../config/retailBeans.js";
import { quoteStoredShipment } from "./beanShipment.js";
import { BEAN_STAMPS_REWARD_PAYMENT_REF } from "../config/loyaltyConstants.js";
import { isKitchenAdminEmail } from "../config/kitchenAdmins.js";
import { validateTipForItems } from "./tipValidation.js";
import {
  CATERING_PICKUP_LEAD_MINUTES,
  CATERING_SECTION,
  missingCateringPickupError,
  pickupLeadError,
} from "../utils/cateringPickupLead.js";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isDuplicateKeyError(err) {
  return err?.code === 11000 || err?.code === 11001;
}

/**
 * Atomically claim the right to create an Order for a hosted checkout paymentRef.
 * Prevents webhook + /order/success recover from both creating kitchen tickets.
 */
async function claimOrLoadExistingPaidOrder(paymentRefVal) {
  const existing = await Order.findOne({ paymentRef: paymentRefVal }).lean();
  if (existing) {
    await HostedCheckoutDraft.findOneAndUpdate(
      { checkoutSessionId: paymentRefVal, status: "pending" },
      {
        $set: {
          status: "fulfilled",
          fulfilledOrderId: existing._id,
        },
        $unset: { lastPlacementError: 1, lastPlacementErrorAt: 1, placementClaimedAt: 1 },
      },
    ).catch(() => {});
    return { kind: "existing", order: existing };
  }

  const draft = await HostedCheckoutDraft.findOne({
    checkoutSessionId: paymentRefVal,
  }).lean();

  if (draft?.fulfilledOrderId) {
    const byFulfilled = await Order.findById(draft.fulfilledOrderId).lean();
    if (byFulfilled) return { kind: "existing", order: byFulfilled };
  }

  // No draft (legacy path) — caller proceeds with create; best-effort only.
  if (!draft) {
    return { kind: "proceed" };
  }

  const claimed = await HostedCheckoutDraft.findOneAndUpdate(
    {
      checkoutSessionId: paymentRefVal,
      status: "pending",
      $or: [
        { placementClaimedAt: null },
        { placementClaimedAt: { $exists: false } },
      ],
    },
    { $set: { placementClaimedAt: new Date() } },
    { new: true },
  );

  if (claimed) return { kind: "claimed" };

  // Another worker claimed — wait for their Order to appear.
  for (let i = 0; i < 20; i++) {
    await sleep(150);
    const waited = await Order.findOne({ paymentRef: paymentRefVal }).lean();
    if (waited) return { kind: "existing", order: waited };

    const d = await HostedCheckoutDraft.findOne({
      checkoutSessionId: paymentRefVal,
    }).lean();
    if (d?.fulfilledOrderId) {
      const o = await Order.findById(d.fulfilledOrderId).lean();
      if (o) return { kind: "existing", order: o };
    }

    // Stale claim (crash mid-placement) — reclaim after 45s.
    if (
      d?.status === "pending" &&
      d.placementClaimedAt &&
      Date.now() - new Date(d.placementClaimedAt).getTime() > 45000
    ) {
      const reclaimed = await HostedCheckoutDraft.findOneAndUpdate(
        {
          checkoutSessionId: paymentRefVal,
          status: "pending",
          placementClaimedAt: d.placementClaimedAt,
        },
        { $set: { placementClaimedAt: new Date() } },
        { new: true },
      );
      if (reclaimed) return { kind: "claimed" };
    }
  }

  // Last chance: if peer finished, return it; otherwise allow create (rare).
  const finalExisting = await Order.findOne({ paymentRef: paymentRefVal }).lean();
  if (finalExisting) return { kind: "existing", order: finalExisting };
  return { kind: "proceed" };
}

async function clearPlacementClaim(paymentRefVal) {
  if (
    !paymentRefVal ||
    paymentRefVal === "ADMIN_DISCOUNT" ||
    paymentRefVal === BEAN_STAMPS_REWARD_PAYMENT_REF
  ) {
    return;
  }
  await HostedCheckoutDraft.findOneAndUpdate(
    { checkoutSessionId: paymentRefVal, status: "pending" },
    { $unset: { placementClaimedAt: 1 } },
  ).catch(() => {});
}

const allowedPaymentStatuses = [
  "pending",
  "authorized",
  "paid",
  "failed",
  "refunded",
];

function computeTotals(items, taxRate = 0, currency = "USD") {
  let foodSubtotalCents = 0;
  for (const item of items) {
    const unit = Math.round(Number(item.price) * 100);
    const qty = Math.max(1, Number(item.quantity ?? 1));
    foodSubtotalCents += unit * qty;
  }
  const taxCents = Math.round(taxableSubtotalCents(items) * Number(taxRate) || 0);
  const subtotal = foodSubtotalCents / 100;
  const tax = taxCents / 100;
  const total = (foodSubtotalCents + taxCents) / 100;
  return { subtotal, tax, total, currency };
}

function orderGrandTotalCents(items, taxRate, tipDollars = 0) {
  let foodSubtotalCents = 0;
  for (const item of items) {
    const unit = Math.round(Number(item.price) * 100);
    const qty = Math.max(1, Number(item.quantity ?? 1));
    foodSubtotalCents += unit * qty;
  }
  const taxCents = Math.round(taxableSubtotalCents(items) * Number(taxRate) || 0);
  const tipCents = Math.round(Number(tipDollars) * 100);
  return foodSubtotalCents + taxCents + tipCents;
}

export function validateOrderPayload(body) {
  const errors = [];
  const {
    customer,
    items,
    pickupTime,
    taxRate,
    paymentRef,
    paymentStatus,
  } = body;

  if (!customer?.name) errors.push("customer.name is required");
  if (!customer?.phone) errors.push("customer.phone is required");

  if (!Array.isArray(items) || items.length === 0) {
    errors.push("items must be a non-empty array");
  } else {
    items.forEach((item, idx) => {
      if (!item.itemType || !["product", "menu"].includes(item.itemType)) {
        errors.push(`items[${idx}].itemType must be 'product' or 'menu'`);
      }
      if (!item.itemId) errors.push(`items[${idx}].itemId is required`);
      if (!item.name) errors.push(`items[${idx}].name is required`);
      if (item.price === undefined || Number(item.price) < 0)
        errors.push(`items[${idx}].price must be >= 0`);
      if (!item.quantity || Number(item.quantity) < 1)
        errors.push(`items[${idx}].quantity must be >= 1`);
    });
  }

  if (
    taxRate !== undefined &&
    (Number(taxRate) < 0 || Number.isNaN(Number(taxRate)))
  ) {
    errors.push("taxRate must be a non-negative number if provided");
  }

  if (paymentStatus && !allowedPaymentStatuses.includes(paymentStatus)) {
    errors.push(
      `paymentStatus must be one of ${allowedPaymentStatuses.join(", ")}`,
    );
  }

  const isAdminOrder = paymentRef === "ADMIN_DISCOUNT";
  const isBeanStampsRewardOrder = paymentRef === BEAN_STAMPS_REWARD_PAYMENT_REF;
  if (paymentStatus !== "paid") {
    errors.push(
      "Payment must be completed before order can be created. paymentStatus must be 'paid'",
    );
  }

  if (
    paymentStatus === "paid" &&
    !paymentRef &&
    !isAdminOrder &&
    !isBeanStampsRewardOrder
  ) {
    errors.push("paymentRef is required when paymentStatus is 'paid'");
  }

  if (pickupTime && Number.isNaN(Date.parse(pickupTime))) {
    errors.push("pickupTime must be a valid date if provided");
  }

  if (body.fulfillment && !["pickup", "ship"].includes(body.fulfillment)) {
    errors.push("fulfillment must be pickup or ship");
  }
  if (body.fulfillment === "ship") {
    const shippingCheck = validateShippingAddress(body.shipping);
    if (!shippingCheck.ok) errors.push(...shippingCheck.errors);
    if (Number(taxRate) > 0) {
      errors.push("Shipped whole-bean orders are not taxed");
    }
    if (!Array.isArray(items) || items.length !== 1 || items[0]?.itemType !== "product") {
      errors.push("A shipped order must contain one whole-bean product");
    } else if (!/yirgacheffe/i.test(items[0].name || "")) {
      errors.push("Only Ethiopian Yirgacheffe can be shipped");
    } else if (Number(items[0].quantity) > MAX_SHIP_BAGS) {
      errors.push(`Quantity must be from 1 to ${MAX_SHIP_BAGS}`);
    }
  }

  return errors;
}

const STORE_TIMEZONE = process.env.STORE_TIMEZONE || "America/New_York";

const _leadParsed = parseInt(process.env.PICKUP_MIN_LEAD_MINUTES ?? "15", 10);
const PICKUP_MIN_LEAD_MINUTES =
  Number.isFinite(_leadParsed) && _leadParsed >= 0 ? _leadParsed : 5;

function validatePickupTimeMeetsMinimumLead(
  pickupTime,
  leadMinutes = PICKUP_MIN_LEAD_MINUTES,
) {
  return pickupLeadError(pickupTime, leadMinutes);
}

async function menuOrderIncludesCatering(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  const objectIds = items
    .filter((item) => item.itemType === "menu" && item.itemId)
    .map((item) =>
      mongoose.Types.ObjectId.isValid(item.itemId)
        ? new mongoose.Types.ObjectId(item.itemId)
        : null,
    )
    .filter(Boolean);
  if (objectIds.length === 0) return false;
  const docs = await MenuItem.find({ _id: { $in: objectIds } })
    .select("section")
    .lean();
  return docs.some((doc) => doc.section === CATERING_SECTION);
}

function formatTime12Hour(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const ampm = h < 12 ? "AM" : "PM";
  return `${hour12}:${String(m || 0).padStart(2, "0")} ${ampm}`;
}

function getHoursMinutesInStoreTz(date, timeZone = STORE_TIMEZONE) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const hour = parseInt(parts.find((p) => p.type === "hour").value, 10);
  const minute = parseInt(parts.find((p) => p.type === "minute").value, 10);
  return { hour, minute };
}

function getDayNameInStoreTz(date, timeZone = STORE_TIMEZONE) {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }).format(
    date,
  );
}

async function validatePickupTimeWithinHours(pickupTime) {
  if (!pickupTime) return null;
  const date = new Date(pickupTime);
  if (Number.isNaN(date.getTime())) return null;

  const location = await Location.findOne({ active: true }).lean();
  if (!location?.hours?.length) return null;

  const dayName = getDayNameInStoreTz(date);
  const { hour: pickupHour, minute: pickupMinute } =
    getHoursMinutesInStoreTz(date);
  const dayHours = location.hours.find((h) => h.day === dayName);

  if (
    !dayHours?.closed &&
    dayHours?.opens != null &&
    dayHours?.closes != null
  ) {
    const [openH, openM] = (dayHours.opens || "06:00").split(":").map(Number);
    const [closeH, closeM] = (dayHours.closes || "18:00")
      .split(":")
      .map(Number);
    const openMinutes = openH * 60 + (openM || 0);
    const closeMinutes = closeH * 60 + (closeM || 0);
    const pickupMinutes = pickupHour * 60 + pickupMinute;
    if (pickupMinutes < openMinutes) {
      return `Pickup time is before opening (${formatTime12Hour(dayHours.opens)}). Please choose a time when we're open.`;
    }
    if (pickupMinutes >= closeMinutes) {
      return `Pickup time is at or after closing (${formatTime12Hour(dayHours.closes)}). Please choose a time when we're open.`;
    }
  } else if (dayHours?.closed) {
    return "We're closed on that day. Please choose another pickup date.";
  }
  return null;
}

async function validateMenuItemsOnlineOrderable(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const menuIds = items
    .filter((i) => i.itemType === "menu" && i.itemId)
    .map((i) => i.itemId);
  if (menuIds.length === 0) return null;
  const objectIds = menuIds
    .map((id) =>
      mongoose.Types.ObjectId.isValid(id)
        ? new mongoose.Types.ObjectId(id)
        : null,
    )
    .filter(Boolean);
  if (objectIds.length === 0) return null;
  const docs = await MenuItem.find({ _id: { $in: objectIds } })
    .select("name onlineOrderable available")
    .lean();
  const byId = new Map(docs.map((d) => [d._id.toString(), d]));
  for (const line of items) {
    if (line.itemType !== "menu" || !line.itemId) continue;
    const doc = byId.get(String(line.itemId));
    if (doc && doc.available === false) {
      return `"${line.name || doc.name}" is currently out of stock. Please remove it from your cart to complete your order.`;
    }
    if (doc && doc.onlineOrderable === false) {
      return `"${line.name || doc.name}" is only available in-store. Please remove it from your cart to complete your order.`;
    }
  }
  return null;
}

/**
 * Create a paid (or admin-comped) online order. Used by POST /api/orders, Clover webhook, and recovery flows.
 * @param {object} body - Same shape as POST /api/orders
 * @param {object|null} user - Authenticated user document (optional for guests)
 * @param {{ orderEventEmitter?: import("events").EventEmitter, skipPrint?: boolean, kitchenBypassHostedCheckoutBlockers?: boolean, hostedCheckoutPaidPlacementBypassPickupScheduling?: boolean }} options
 * @returns {Promise<{ ok: true, order: object, idempotent?: boolean } | { ok: false, status: number, errors?: string[], message?: string }>}
 */
export async function placeOnlineOrder(body, user, options = {}) {
  const {
    orderEventEmitter = null,
    skipPrint = false,
    kitchenBypassHostedCheckoutBlockers = false,
    hostedCheckoutPaidPlacementBypassPickupScheduling = false,
  } = options;

  const skipPickupScheduling =
    kitchenBypassHostedCheckoutBlockers ||
    Boolean(hostedCheckoutPaidPlacementBypassPickupScheduling);

  const errors = validateOrderPayload(body);
  if (errors.length) {
    return { ok: false, status: 400, errors };
  }

  let {
    customer,
    items,
    pickupTime,
    taxRate = 0,
    notes,
    paymentRef,
    paymentStatus,
  } = body;
  const beanStampsRedeemCartKey =
    typeof body.beanStampsRedeemCartKey === "string"
      ? body.beanStampsRedeemCartKey.trim()
      : "";

  const paymentStatusVal = paymentStatus || "pending";
  const paymentRefVal = paymentRef;

  if (
    paymentStatusVal === "paid" &&
    paymentRefVal &&
    paymentRefVal !== "ADMIN_DISCOUNT" &&
    paymentRefVal !== BEAN_STAMPS_REWARD_PAYMENT_REF
  ) {
    const claim = await claimOrLoadExistingPaidOrder(paymentRefVal);
    if (claim.kind === "existing") {
      return { ok: true, order: claim.order, idempotent: true };
    }
  }

  if (body.fulfillment === "ship" && !isBeanShippingEnabled()) {
    return {
      ok: false,
      status: 400,
      message: "Bean shipping is not available.",
    };
  }

  if (beanStampsRedeemCartKey && !isBeanStampsEnabled()) {
    return {
      ok: false,
      status: 400,
      errors: ["Bean Stamps is not available."],
    };
  }

  if (beanStampsRedeemCartKey && !user) {
    return {
      ok: false,
      status: 401,
      message: "Sign in to use Bean Stamps rewards.",
    };
  }

  if (body.fulfillment === "ship" && beanStampsRedeemCartKey) {
    return {
      ok: false,
      status: 400,
      message: "Rewards cannot be used on shipped bean orders.",
    };
  }
  if (body.fulfillment === "ship" && paymentRefVal === "ADMIN_DISCOUNT") {
    return {
      ok: false,
      status: 400,
      message: "Shipped orders cannot be comped.",
    };
  }

  if (!skipPickupScheduling && body.fulfillment !== "ship") {
    const cateringOrder = await menuOrderIncludesCatering(items);
    if (cateringOrder) {
      const missingPickup = missingCateringPickupError(pickupTime);
      if (missingPickup) {
        return { ok: false, status: 400, message: missingPickup };
      }
    }
    const pickupLeadErrorMessage = validatePickupTimeMeetsMinimumLead(
      pickupTime,
      cateringOrder ? CATERING_PICKUP_LEAD_MINUTES : PICKUP_MIN_LEAD_MINUTES,
    );
    if (pickupLeadErrorMessage) {
      return { ok: false, status: 400, message: pickupLeadErrorMessage };
    }

    const pickupTimeError = await validatePickupTimeWithinHours(pickupTime);
    if (pickupTimeError) {
      return { ok: false, status: 400, message: pickupTimeError };
    }
  }

  const isAdminOrder = paymentRefVal === "ADMIN_DISCOUNT";
  const isBeanStampsRewardOrder =
    paymentRefVal === BEAN_STAMPS_REWARD_PAYMENT_REF;

  if (isBeanStampsRewardOrder) {
    if (!isBeanStampsEnabled()) {
      return {
        ok: false,
        status: 400,
        errors: ["Bean Stamps is not available."],
      };
    }
    if (!user) {
      return {
        ok: false,
        status: 401,
        message: "Sign in to use Bean Stamps rewards.",
      };
    }
    if (!beanStampsRedeemCartKey) {
      return {
        ok: false,
        status: 400,
        message: "Bean Stamps reward checkout requires a reward to be applied.",
      };
    }
  }

  if (!isAdminOrder && !kitchenBypassHostedCheckoutBlockers) {
    const location = await Location.findOne({ active: true })
      .select("onlineOrderingPaused")
      .lean();
    if (location?.onlineOrderingPaused) {
      return {
        ok: false,
        status: 503,
        message:
          "Online ordering is temporarily unavailable. Please try again later or contact the cafe.",
      };
    }
  }
  if (isAdminOrder && !isAdminOrderCompEnabled()) {
    return {
      ok: false,
      status: 403,
      message: "Admin comped orders are disabled in this environment.",
    };
  }
  if (!isAdminOrder && !kitchenBypassHostedCheckoutBlockers) {
    const inStoreOnlyError = await validateMenuItemsOnlineOrderable(items);
    if (inStoreOnlyError) {
      return { ok: false, status: 400, message: inStoreOnlyError };
    }
  }
  if (isAdminOrder) {
    if (!user) {
      return { ok: false, status: 401, message: "Authentication required for admin orders" };
    }
    if (!isKitchenAdminEmail(user.email)) {
      return {
        ok: false,
        status: 403,
        message: "Only authorized admins can place comped orders",
      };
    }
  }

  let loyaltyRedeemApplied = false;
  let loyaltyDiscountSubtotal = 0;

  if (beanStampsRedeemCartKey) {
    if (isAdminOrder) {
      return {
        ok: false,
        status: 400,
        message: "Bean Stamps cannot be applied to comped orders.",
      };
    }
    const rewardLine = (items || []).find(
      (item) => String(item.cartKey || "") === beanStampsRedeemCartKey,
    );
    if (isWholeBeanLine(rewardLine)) {
      return {
        ok: false,
        status: 400,
        message: "Bean Stamps rewards cannot be used on bags of beans.",
      };
    }
    try {
      const applied = applyLoyaltyRedeemToItems(
        items,
        beanStampsRedeemCartKey,
        Number(taxRate) || 0,
      );
      items = applied.items;
      loyaltyRedeemApplied = true;
      loyaltyDiscountSubtotal = applied.loyaltyDiscountSubtotal;
    } catch (e) {
      return {
        ok: false,
        status: 400,
        message: e.message || "Invalid reward redemption",
      };
    }
  }

  let shipmentQuote = null;
  if (body.fulfillment === "ship") {
    shipmentQuote = await quoteStoredShipment(items, {
      requireStock: false,
      couponCode: body.couponCode,
    });
    if (!shipmentQuote.ok) {
      return {
        ok: false,
        status: shipmentQuote.status || 400,
        message: shipmentQuote.message,
      };
    }
    items = shipmentQuote.items;
  }

  let totals = computeTotals(items, taxRate);
  let tip = 0;
  const tipStyle = body.tipStyle === "dollars" ? "dollars" : "percent";
  if (shipmentQuote) {
    totals = {
      subtotal: shipmentQuote.subtotal,
      tax: 0,
      tip: 0,
      shipping: shipmentQuote.shipping,
      discount: shipmentQuote.discount || 0,
      total: shipmentQuote.total,
      currency: "USD",
    };
  } else if (!isAdminOrder) {
    const tipRaw = body.tip;
    if (tipRaw !== undefined && tipRaw !== null && tipRaw !== "") {
      const tipCheck = validateTipForItems(tipRaw, items, { tipStyle });
      if (!tipCheck.ok) {
        return { ok: false, status: 400, errors: [tipCheck.error] };
      }
      tip = tipCheck.tipDollars;
    }
    totals = {
      ...totals,
      tip,
      total: orderGrandTotalCents(items, taxRate, tip) / 100,
    };
  } else {
    totals = {
      subtotal: totals.subtotal,
      tax: totals.tax,
      tip: 0,
      shipping: 0,
      total: 0,
      currency: totals.currency,
    };
  }

  if (isBeanStampsRewardOrder) {
    if (!loyaltyRedeemApplied) {
      return {
        ok: false,
        status: 400,
        message: "Bean Stamps reward could not be applied to this order.",
      };
    }
    if (tip > 0) {
      return {
        ok: false,
        status: 400,
        message:
          "Tips cannot be added to a fully reward-covered order. Remove the tip or add items so the total is greater than zero.",
      };
    }
    if (totals.total > 0.005) {
      return {
        ok: false,
        status: 400,
        message:
          "Bean Stamps reward checkout is only allowed when the order total is $0.00.",
      };
    }
  }

  const isGuest = !user;
  const userId = user?._id || undefined;

  const session = await mongoose.startSession();
  let order;
  const shippingCheck =
    body.fulfillment === "ship" ? validateShippingAddress(body.shipping) : null;
  const orderPayload = {
    userId,
    isGuest,
    customer,
    items,
    pickupTime: body.fulfillment === "ship" ? undefined : pickupTime,
    fulfillment: body.fulfillment === "ship" ? "ship" : "pickup",
    couponCode: body.fulfillment === "ship" ? shipmentQuote?.couponCode || "" : "",
    shippingAddress: shippingCheck?.ok ? shippingCheck.address : undefined,
    notes,
    paymentRef: paymentRefVal,
    paymentStatus: paymentStatusVal,
    status: "placed",
    totals,
    loyaltyRedeemApplied,
    loyaltyDiscountSubtotal,
  };

  const runLoyaltyInSession = async (s) => {
    if (beanStampsRedeemCartKey) {
      await assertUserHasFullStampCard(user._id, s);
    }
    const [created] = await Order.create([orderPayload], { session: s });
    order = created;
    await processLoyaltyAfterPaidOrder({
      session: s,
      userId,
      orderId: order._id,
      totals: order.totals,
      paymentStatus: order.paymentStatus,
      paymentRef: order.paymentRef,
      loyaltyRedeemApplied,
    });
  };

  try {
    await session.withTransaction(() => runLoyaltyInSession(session));
  } catch (txnErr) {
    if (
      txnErr?.message?.includes("Bean Stamps") ||
      txnErr?.message?.includes("reward") ||
      txnErr?.message?.includes("Collect 20")
    ) {
      await clearPlacementClaim(paymentRefVal);
      return { ok: false, status: 400, message: txnErr.message };
    }
    if (isDuplicateKeyError(txnErr)) {
      const existing = await Order.findOne({ paymentRef: paymentRefVal }).lean();
      if (existing) {
        await HostedCheckoutDraft.findOneAndUpdate(
          { checkoutSessionId: paymentRefVal },
          {
            $set: {
              status: "fulfilled",
              fulfilledOrderId: existing._id,
            },
            $unset: {
              lastPlacementError: 1,
              lastPlacementErrorAt: 1,
              placementClaimedAt: 1,
            },
          },
        ).catch(() => {});
        return { ok: true, order: existing, idempotent: true };
      }
    }
    const msg = String(txnErr?.message || "");
    const noReplica =
      msg.includes("replica set") ||
      msg.includes("mongos") ||
      txnErr?.code === 20;
    if (noReplica) {
      try {
        if (beanStampsRedeemCartKey) {
          await assertUserHasFullStampCard(user._id, null);
        }
        order = await Order.create(orderPayload);
        await processLoyaltyAfterPaidOrder({
          session: null,
          userId,
          orderId: order._id,
          totals: order.totals,
          paymentStatus: order.paymentStatus,
          paymentRef: order.paymentRef,
          loyaltyRedeemApplied,
        });
      } catch (createErr) {
        if (isDuplicateKeyError(createErr)) {
          const existing = await Order.findOne({
            paymentRef: paymentRefVal,
          }).lean();
          if (existing) {
            await HostedCheckoutDraft.findOneAndUpdate(
              { checkoutSessionId: paymentRefVal },
              {
                $set: {
                  status: "fulfilled",
                  fulfilledOrderId: existing._id,
                },
                $unset: {
                  lastPlacementError: 1,
                  lastPlacementErrorAt: 1,
                  placementClaimedAt: 1,
                },
              },
            ).catch(() => {});
            return { ok: true, order: existing, idempotent: true };
          }
        }
        await clearPlacementClaim(paymentRefVal);
        throw createErr;
      }
    } else {
      await clearPlacementClaim(paymentRefVal);
      throw txnErr;
    }
  } finally {
    await session.endSession();
  }

  const orderObj = order.toObject ? order.toObject() : order;

  if (
    paymentStatusVal === "paid" &&
    paymentRefVal &&
    paymentRefVal !== "ADMIN_DISCOUNT" &&
    paymentRefVal !== BEAN_STAMPS_REWARD_PAYMENT_REF
  ) {
    await HostedCheckoutDraft.findOneAndUpdate(
      { checkoutSessionId: paymentRefVal },
      {
        $set: {
          status: "fulfilled",
          fulfilledOrderId: order._id,
        },
        $unset: {
          lastPlacementError: 1,
          lastPlacementErrorAt: 1,
          placementClaimedAt: 1,
        },
      },
    ).catch(() => {});
  }

  if (paymentStatusVal === "paid" && !skipPrint) {
    try {
      const { printReceipt } = await import("./clover.js");
      printReceipt(order).catch((err) => {
        console.error("Receipt printing failed for order:", order._id, err);
      });
    } catch (err) {
      console.error("Failed to import printReceipt service:", err);
    }
  }

  if (paymentStatusVal === "paid" && orderPayload.fulfillment === "ship") {
    try {
      const { sendShipmentOrderEmail } = await import("./email.js");
      await sendShipmentOrderEmail(orderObj);
    } catch (err) {
      console.error("Shipment order email failed:", err?.message || err);
    }
  }

  if (orderEventEmitter) {
    orderEventEmitter.emit("order:created", order);
  }

  return { ok: true, order: orderObj };
}
