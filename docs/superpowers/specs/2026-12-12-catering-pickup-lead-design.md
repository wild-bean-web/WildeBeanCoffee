# Catering Pickup Lead — Design

**Date:** 2026-12-12  
**Status:** Approved  
**Branch:** `feature/ship-today-main` (from `dev`)  
**Site:** wildbeancoffeeshop.com pickup checkout (`/order`)

## Goal

Give the shop at least 5 hours to prepare any order that includes catering. That order uses the existing pickup picker, and every time it offers is at least 5 hours after the customer places the order.

## Approach

Keep one pickup time on the order. When the cart contains any item in the Catering section, the existing Preferred Pickup Time control uses a 5-hour lead instead of the regular 15-minute lead. Slots stay every 10 minutes, inside store hours, on the same 30-day calendar. The server applies the same rule from the menu items it loads, so the browser cannot submit a sooner time.

## Checkout

A cart with no Catering item is unchanged: 10-minute slots, first slot at least 15 minutes from now, store hours only.

A cart with one or more Catering items, including a cart that also has drinks or food:

- One pickup time for the whole order. Other items wait for that time.
- Same date list and 10-minute buttons.
- The first button is the next 10-minute mark that is at least 5 hours after the current time and still before close.
- If that mark is at or after close (6:00 PM), today has no times. The next choice is the next open morning: 7:00 AM Monday–Saturday, 8:00 AM Sunday.
- The picker says catering needs 5 hours to prepare.
- A time already chosen that is no longer 5 hours out is cleared when a Catering item is added, and again while the customer sits on checkout. The page already rechecks the regular lead once a minute; that check uses 5 hours when the cart has catering.
- Place Order stays disabled until a valid catering time is selected.

Examples, shop closes 6:00 PM:

- Order at 10:03 AM → first slot 3:10 PM the same day.
- Order at 12:50 PM → first slot 5:50 PM the same day.
- Order at 1:00 PM → no same-day slots; next slot is the next open morning.

## Server

Normal pickup placement:

- Load each menu line from the database. If any line’s section is `Catering`, the lead is 300 minutes. Otherwise it stays `PICKUP_MIN_LEAD_MINUTES` (15).
- A catering order must include `pickupTime`. Missing or unparseable times are rejected.
- `pickupTime` must be at least 300 minutes after the server’s clock at placement, and inside store hours for that calendar day in `America/New_York`.
- The stored order still has one `pickupTime`. Kitchen tickets and the confirmation page keep printing that time. No new field.

The kitchen recovery path that already skips pickup scheduling (`skipPickupScheduling`) stays skipped, so a paid checkout can still be recorded when its slot has passed.

Shipped bean orders do not use this rule.

## Testing

- A catering cart’s first slot is at least 5 hours out and on a 10-minute mark inside open hours.
- A catering cart after 1:00 PM offers no same-day slot and does offer the next open morning.
- A non-catering cart still allows a slot 15 minutes out.
- Adding a Catering item clears a selected time that is sooner than 5 hours.
- The placement API rejects a catering order with no pickup time, a pickup under 5 hours, and a pickup outside store hours.
- The placement API accepts a catering pickup 5 hours out during open hours and stores that single time.
- A non-catering order is still accepted at the 15-minute lead.
