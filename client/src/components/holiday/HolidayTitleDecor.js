"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { TreeIcon } from "./HolidayIcons";

const MIN_TITLE_PX = 22;

function isVisible(element) {
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = getComputedStyle(element);
  return style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity) > 0.05;
}

/** The home hero carousel swaps its title every few seconds, so it gets no snow. */
function inCarousel(element) {
  const section = element.closest("section");
  return Boolean(section?.querySelector('[aria-label="Go to slide 1"]'));
}

/** Nearest ancestor with its own background: the header band the title sits in. */
function headerBand(element) {
  let node = element.parentElement;
  while (node && node !== document.body && node.tagName !== "MAIN") {
    const bg = getComputedStyle(node).backgroundColor;
    if (bg && bg !== "transparent" && !bg.startsWith("rgba(0, 0, 0, 0)")) return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * Measure where the top of each letter actually is, so a small pile of snow can
 * sit on it. Canvas gives the glyph's ink height; the text Range gives its box.
 */
function snowPilesFor(title, context) {
  const piles = [];
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  let textNode = walker.nextNode();
  while (textNode) {
    const style = getComputedStyle(textNode.parentElement);
    const fontSize = parseFloat(style.fontSize);
    if (fontSize >= MIN_TITLE_PX && textNode.parentElement.closest("[aria-hidden='true']") === null) {
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = textNode.textContent;
      for (let i = 0; i < text.length; i += 1) {
        const char = text[i];
        if (!char.trim()) continue;
        const range = document.createRange();
        range.setStart(textNode, i);
        range.setEnd(textNode, i + 1);
        const rect = range.getClientRects()[0];
        if (!rect || rect.width === 0) continue;
        const metrics = context.measureText(char);
        const inkAscent = metrics.actualBoundingBoxAscent;
        if (!(inkAscent > fontSize * 0.25)) continue; // skip dots, commas and dashes
        const fontAscent = metrics.fontBoundingBoxAscent || rect.height * 0.8;
        const inkTop = rect.top + (fontAscent - inkAscent);
        const height = Math.max(3, fontSize * 0.12);
        const width = rect.width * 0.86;
        piles.push({
          left: rect.left + (rect.width - width) / 2 + window.scrollX,
          top: inkTop - height * 0.6 + window.scrollY,
          width,
          height,
        });
      }
    }
    textNode = walker.nextNode();
  }
  return piles;
}

/** Boxes of everything readable or clickable in the band, so the tree never covers it. */
function occupiedRects(band) {
  const rects = [];
  const walker = document.createTreeWalker(band, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (node.textContent.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      rects.push(...range.getClientRects());
    }
    node = walker.nextNode();
  }
  band.querySelectorAll("button, input, select, img, svg, a").forEach((element) => {
    if (!element.closest(".holiday-title-decor")) rects.push(element.getBoundingClientRect());
  });
  return rects.filter((rect) => rect.width > 0 && rect.height > 0);
}

function overlaps(a, b, gap = 10) {
  return a.left - gap < b.right && a.right + gap > b.left && a.top - gap < b.bottom && a.bottom + gap > b.top;
}

function measure() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const piles = [];
  const trees = [];
  const titles = Array.from(document.querySelectorAll("main h1")).filter(
    (title) => isVisible(title) && !inCarousel(title),
  );
  for (const title of titles) {
    piles.push(...snowPilesFor(title, context));
    const band = headerBand(title);
    if (band && window.innerWidth >= 1024) {
      const rect = band.getBoundingClientRect();
      if (rect.height >= 110 && rect.height <= 700) {
        const size = Math.min(130, rect.height - 16);
        const width = size * 0.73;
        const inset = Math.max(24, rect.width * 0.06);
        const top = rect.bottom - size - 4;
        const occupied = occupiedRects(band);
        // Only where the band has empty floor space: left corner first, then right.
        for (const left of [rect.left + inset, rect.right - inset - width]) {
          const box = { left, top, right: left + width, bottom: top + size };
          if (!occupied.some((other) => overlaps(box, other))) {
            trees.push({ left: left + window.scrollX, top: top + window.scrollY, size });
            break;
          }
        }
      }
    }
  }
  return { piles, trees };
}

/** Snow collecting on page titles, and a decorated tree standing in the title's header band. */
export default function HolidayTitleDecor() {
  const pathname = usePathname();
  const [layout, setLayout] = useState({ piles: [], trees: [] });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setLayout(measure()));
    };
    // Titles fade and slide in, and data loads above them, so measure a few times.
    const timers = [0, 400, 1200, 2500, 4500].map((ms) => window.setTimeout(update, ms));
    document.fonts?.ready.then(update);
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [pathname]);

  return (
    <div className="holiday-title-decor" aria-hidden="true">
      {layout.piles.map((pile, index) => (
        <span
          key={`p${index}`}
          className="holiday-snow-pile"
          style={{
            left: pile.left,
            top: pile.top,
            width: pile.width,
            height: pile.height,
            animationDelay: `${Math.min(index * 45, 900)}ms`,
          }}
        />
      ))}
      {layout.trees.map((tree, index) => (
        <span
          key={`t${index}`}
          className="holiday-band-tree"
          style={{ left: tree.left, top: tree.top, height: tree.size, width: tree.size * 0.73 }}
        >
          <TreeIcon className="h-full w-full" />
        </span>
      ))}
    </div>
  );
}
