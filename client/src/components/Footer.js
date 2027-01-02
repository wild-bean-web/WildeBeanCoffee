"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Lottie from "lottie-react";
import { SOCIAL_MEDIA_LINKS } from "@/lib/socialMediaLinks";
import { CAREERS_FORM_URL } from "@/lib/constants";
import { APP_VERSION } from "@/lib/appVersion";
import { useHolidayModule } from "@/lib/useHolidayModule";

const loadHolidayFooterBits = () => import("@/components/holiday/HolidayFooterBits");

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const HolidayFooterBits = useHolidayModule(loadHolidayFooterBits);
  const [instagramAnimation, setInstagramAnimation] = useState(null);
  const [facebookAnimation, setFacebookAnimation] = useState(null);
  const [tiktokAnimation, setTiktokAnimation] = useState(null);

  // Load Lottie animations
  useEffect(() => {
    // Load Instagram animation
    fetch("/animations/Instagram.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.text();
      })
      .then((text) => {
        try {
          const data = JSON.parse(text);
          setInstagramAnimation(data);
        } catch (parseError) {
          console.error("Failed to parse Instagram Lottie JSON:", parseError);
        }
      })
      .catch((err) => console.error("Failed to load Instagram Lottie animation:", err));

    // Load Facebook animation
    fetch("/animations/Facebook.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.text();
      })
      .then((text) => {
        try {
          const data = JSON.parse(text);
          setFacebookAnimation(data);
        } catch (parseError) {
          console.error("Failed to parse Facebook Lottie JSON:", parseError);
        }
      })
      .catch((err) => console.error("Failed to load Facebook Lottie animation:", err));

    // Load TikTok animation
    fetch("/animations/Tiktok.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.text();
      })
      .then((text) => {
        try {
          const data = JSON.parse(text);
          setTiktokAnimation(data);
        } catch (parseError) {
          console.error("Failed to parse TikTok Lottie JSON:", parseError);
        }
      })
      .catch((err) => console.error("Failed to load TikTok Lottie animation:", err));
  }, []);

  return (
    <footer className="w-full max-w-full overflow-x-hidden bg-[var(--coffee-brown-dark)] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="mb-4 text-lg font-semibold">Wild Bean Coffee</h3>
            <p className="text-sm text-gray-300">
              Coffee, food, and drinks for pickup. Yirgacheffe bags for pickup
              or shipping.
            </p>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-semibold">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/shop"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Shop Coffee Beans
                </Link>
              </li>
              <li>
                <Link
                  href="/menu"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Menu
                </Link>
              </li>
              <li>
                <Link
                  href="/location"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Location & Hours
                </Link>
              </li>
              <li>
                <Link
                  href="/order"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Order Online
                </Link>
              </li>
              <li>
                <a
                  href={CAREERS_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Careers
                </a>
                <p className="mt-1 text-xs text-gray-400">
                  Opens a Google Form. Google collects what you submit there.
                  We do not add you to a marketing list.
                </p>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-semibold">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/privacy"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy#cookies"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/accessibility"
                  className="text-gray-300 transition-colors hover:text-[var(--lime-green)]"
                >
                  Accessibility
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-semibold">Contact</h3>
            <p className="mb-2 text-sm text-gray-300">
              1532 Rockville Pike, Rockville, MD 20852
            </p>
            <p className="mb-2 text-sm text-gray-300">
              Mon–Sat 7 AM–6 PM, Sun 8 AM–6 PM
            </p>
            <p className="mb-2 text-sm text-gray-300">
              <a href="tel:+12272807062" className="transition-colors hover:text-[var(--lime-green)]">
                +1 227-280-7062
              </a>
            </p>
            <p className="mb-4 text-sm text-gray-300">
              <a href="mailto:info@wildbeancoffeeshop.com" className="transition-colors hover:text-[var(--lime-green)]">
                info@wildbeancoffeeshop.com
              </a>
            </p>
            <p className="mb-8 text-sm text-gray-300">
              <Link href="/location" className="transition-colors hover:text-[var(--lime-green)]">
                Location, hours & directions
              </Link>
            </p>
            {/* Social Media Icons */}
            <div className="flex items-center gap-4">
              <motion.a
                href={SOCIAL_MEDIA_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-[var(--lime-green-light)] p-2 transition-all hover:shadow-lg"
                aria-label="Follow us on Instagram"
              >
                {instagramAnimation ? (
                  <Lottie
                    animationData={instagramAnimation}
                    loop={true}
                    autoplay={true}
                    className="h-full w-full"
                  />
                ) : (
                  <span className="text-2xl">📷</span>
                )}
              </motion.a>
              <motion.a
                href={SOCIAL_MEDIA_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-[var(--lime-green-light)] p-2 transition-all hover:shadow-lg"
                aria-label="Follow us on Facebook"
              >
                {facebookAnimation ? (
                  <Lottie
                    animationData={facebookAnimation}
                    loop={true}
                    autoplay={true}
                    className="h-full w-full"
                  />
                ) : (
                  <span className="text-2xl">👤</span>
                )}
              </motion.a>
              <motion.a
                href={SOCIAL_MEDIA_LINKS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-[var(--lime-green-light)] p-2 transition-all hover:shadow-lg"
                aria-label="Follow us on TikTok"
              >
                {tiktokAnimation ? (
                  <Lottie
                    animationData={tiktokAnimation}
                    loop={true}
                    autoplay={true}
                    className="h-full w-full"
                  />
                ) : (
                  <span className="text-2xl">🎵</span>
                )}
              </motion.a>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-700 pt-8 pb-[60px] text-center text-sm text-gray-400">
          {/* eslint-disable-next-line react-hooks/static-components */}
          {HolidayFooterBits ? <HolidayFooterBits /> : null}
          <p className="mb-1">
            &copy; {currentYear} Wild Bean Coffee. All rights reserved.
            <span className="ml-2 text-xs text-gray-400">v{APP_VERSION}</span>
          </p>
          <p className="text-xs text-gray-400">
            Menu and product images are illustrative only. They may be digitally created, generated, or stock imagery and do not represent actual items.             See{" "}
            <Link href="/terms" className="text-gray-400 underline hover:text-[var(--lime-green)]">
              Terms of Use
            </Link>{" "}
            for details.
          </p>
        </div>
      </div>
    </footer>
  );
}

