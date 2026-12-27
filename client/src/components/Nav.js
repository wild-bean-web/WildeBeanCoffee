"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { isKitchenAdminEmail } from "@/lib/kitchenAdmin";
import ProfileDropdown from "./ProfileDropdown";
import Lottie from "lottie-react";
import Toast from "./Toast";
import { BEAN_STAMPS_ENABLED } from "@/lib/loyaltyConstants";
import { useHolidayTheme } from "@/context/HolidayThemeContext";
import { useHolidayModule } from "@/lib/useHolidayModule";

const loadLogoSantaHat = () => import("@/components/holiday/LogoSantaHat");

const DOORDASH_STORE_URL =
  "https://www.doordash.com/store/41513961?utm_source=mx_share";

function DoorDashDeliveryLink({ className = "", onClick }) {
  return (
    <a
      href={DOORDASH_STORE_URL}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[var(--coffee-brown)] px-4 py-1.5 text-center font-semibold text-[var(--coffee-brown)] transition-colors hover:bg-[var(--coffee-brown)] hover:text-white ${className}`}
    >
      DoorDash Delivery
      <svg
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 3h6v6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 14 21 3" />
      </svg>
    </a>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const [userAvatarAnimation, setUserAvatarAnimation] = useState(null);
  const [toast, setToast] = useState(null);

  const isAdmin = Boolean(user?.email && isKitchenAdminEmail(user.email));
  const { enabled: holidayOn } = useHolidayTheme();
  const LogoSantaHat = useHolidayModule(loadLogoSantaHat);

  // Load userAvatar animation
  useEffect(() => {
    fetch("/animations/userAvatar.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.text();
      })
      .then((text) => {
        try {
          const data = JSON.parse(text);
          setUserAvatarAnimation(data);
        } catch (parseError) {
          console.error("Failed to parse userAvatar Lottie JSON:", parseError);
        }
      })
      .catch((err) => console.error("Failed to load userAvatar Lottie animation:", err));
  }, []);

  const isActive = (path) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(path);
  };

  /** Main cart/checkout lives at /order; success/failure are separate. */
  const orderNavIsCheckout =
    pathname === "/order" ||
    (pathname.startsWith("/order/") &&
      pathname !== "/order/success" &&
      pathname !== "/order/failure");
  const orderNavLabel = orderNavIsCheckout ? "Checkout" : "Order Online";

  const linkClass = (path) => {
    const baseClass =
      "text-sm font-medium transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-0.5 after:transition-all";
    if (isActive(path)) {
      return `${baseClass} text-[var(--lime-green-ink)] after:w-full after:bg-[var(--lime-green)]`;
    }
    return `${baseClass} text-[var(--coffee-brown)] hover:text-[var(--lime-green-ink)] after:w-0 after:bg-[var(--lime-green)] hover:after:w-full`;
  };

  const beanStampsIcon = (
    <Image
      src="/images/RewardIcons/ApplyReward/Apply-reward.png"
      alt=""
      width={24}
      height={24}
      className="h-6 w-6 shrink-0 object-contain drop-shadow-sm"
      aria-hidden
    />
  );

  const beanStampsPillBase =
    "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 font-semibold transition-colors shadow-sm";
  const beanStampsNavActive = `${beanStampsPillBase} border-[var(--lime-green)] bg-[var(--lime-green)]/15 text-[var(--lime-green-ink)]`;
  const beanStampsNavIdle = `${beanStampsPillBase} border-amber-400/70 bg-gradient-to-r from-amber-50 to-lime-50 text-[var(--coffee-brown)] hover:border-[var(--lime-green)] hover:from-lime-50 hover:to-amber-50 hover:shadow`;

  const handleSignOutSuccess = (errorMessage) => {
    if (errorMessage) {
      setToast({
        message: errorMessage,
        type: "error",
        position: "center",
        autoClose: false,
      });
    } else {
      setToast({
        message: "You have been signed out successfully!",
        type: "success",
        position: "center",
        autoClose: false,
      });
    }
  };

  const handleToastClose = () => {
    const wasSuccess = toast?.type === "success";
    setToast(null);
    // Redirect to home after closing success toast
    if (wasSuccess) {
      setTimeout(() => {
        router.push("/");
      }, 100);
    }
  };

  return (
    <nav className="sticky top-0 z-50 w-full max-w-full bg-white shadow-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 min-w-0 items-center justify-between gap-2 lg:h-auto lg:min-h-16 lg:py-2">
          <Link href="/" className={`relative flex h-16 flex-shrink-0 items-center gap-2 ${holidayOn ? "overflow-visible" : "overflow-hidden"}`}>
            {/* eslint-disable-next-line react-hooks/static-components */}
            {LogoSantaHat ? <LogoSantaHat /> : null}
            {holidayOn ? (
              <span className="flex h-16 items-center overflow-hidden">
                <Image
                  src="/images/logo/LogoWtext.png"
                  alt="Wild Bean Coffee"
                  width={400}
                  height={128}
                  className="h-32 w-auto"
                  priority
                  unoptimized
                />
              </span>
            ) : (
              <Image
                src="/images/logo/LogoWtext.png"
                alt="Wild Bean Coffee"
                width={400}
                height={128}
                className="h-32 w-auto"
                priority
                unoptimized
              />
            )}
          </Link>
          <div className="hidden lg:flex lg:items-center lg:gap-6 lg:flex-shrink-0">
            <Link href="/" className={linkClass("/")}>
              Home
            </Link>
            <Link href="/shop" className={linkClass("/shop")}>
              Shop
            </Link>
            <Link href="/menu" className={linkClass("/menu")}>
              Menu
            </Link>
            <Link href="/location" className={linkClass("/location")}>
              Location
            </Link>
            {BEAN_STAMPS_ENABLED && (
              <Link
                href="/rewards"
                className={`text-sm ${isActive("/rewards") ? beanStampsNavActive : beanStampsNavIdle}`}
              >
                {beanStampsIcon}
                <span>Bean Stamps</span>
              </Link>
            )}
            <div className="flex flex-col items-stretch gap-1.5">
              <Link
                href="/order"
                className={`rounded-full px-4 py-2 text-center text-sm font-semibold text-white transition-colors ${
                  isActive("/order")
                    ? "bg-[var(--lime-green-ink-dark)]"
                    : "bg-[var(--lime-green-ink)] hover:bg-[var(--lime-green-ink-dark)]"
                }`}
              >
                {orderNavLabel}
              </Link>
              <DoorDashDeliveryLink className="text-sm" />
            </div>
            {/* Kitchen Dashboard - Admin Only */}
            {isAdmin && (
              <Link
                href="/kitchen"
                className={`rounded-full px-4 py-2 text-sm font-semibold text-white transition-colors ${
                  isActive("/kitchen")
                    ? "bg-[var(--coffee-brown-dark)]"
                    : "bg-[var(--coffee-brown)] hover:bg-[var(--coffee-brown-dark)]"
                }`}
              >
                Kitchen Dashboard
              </Link>
            )}
            {/* Auth Section */}
            {user ? (
              <ProfileDropdown
                user={user}
                onSignOut={signOut}
                userAvatarAnimation={userAvatarAnimation}
                onSignOutSuccess={handleSignOutSuccess}
              />
            ) : (
              <Link
                href="/auth"
                className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--coffee-brown)] border-2 border-[var(--coffee-brown)] hover:bg-[var(--coffee-brown)] hover:text-white transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
          {/* Mobile/tablet menu button (shown below lg breakpoint) */}
          <button
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <svg
                className="h-6 w-6 text-[var(--coffee-brown)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="h-6 w-6 text-[var(--coffee-brown)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile/tablet menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden">
          <div className="border-t border-gray-200 bg-white px-4 py-4 shadow-lg">
            <div className="flex flex-col space-y-4">
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-base font-medium transition-colors ${
                  isActive("/")
                    ? "text-[var(--lime-green-ink)]"
                    : "text-[var(--coffee-brown)] hover:text-[var(--lime-green-ink)]"
                }`}
              >
                Home
              </Link>
              <Link
                href="/shop"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-base font-medium transition-colors ${
                  isActive("/shop")
                    ? "text-[var(--lime-green-ink)]"
                    : "text-[var(--coffee-brown)] hover:text-[var(--lime-green-ink)]"
                }`}
              >
                Shop
              </Link>
              <Link
                href="/menu"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-base font-medium transition-colors ${
                  isActive("/menu")
                    ? "text-[var(--lime-green-ink)]"
                    : "text-[var(--coffee-brown)] hover:text-[var(--lime-green-ink)]"
                }`}
              >
                Menu
              </Link>
              <Link
                href="/location"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-base font-medium transition-colors ${
                  isActive("/location")
                    ? "text-[var(--lime-green-ink)]"
                    : "text-[var(--coffee-brown)] hover:text-[var(--lime-green-ink)]"
                }`}
              >
                Location
              </Link>
              {BEAN_STAMPS_ENABLED && (
                <Link
                  href="/rewards"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`text-base w-fit ${
                    isActive("/rewards") ? beanStampsNavActive : beanStampsNavIdle
                  }`}
                >
                  {beanStampsIcon}
                  <span>Bean Stamps</span>
                </Link>
              )}
              <Link
                href="/order"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`mt-2 rounded-full px-4 py-2 text-center text-base font-semibold text-white transition-colors ${
                  isActive("/order")
                    ? "bg-[var(--lime-green-ink-dark)]"
                    : "bg-[var(--lime-green-ink)] hover:bg-[var(--lime-green-ink-dark)]"
                }`}
              >
                {orderNavLabel}
              </Link>
              <DoorDashDeliveryLink
                className="text-base"
                onClick={() => setIsMobileMenuOpen(false)}
              />
              {/* Kitchen Dashboard - Admin Only (Mobile) */}
              {isAdmin && (
                <Link
                  href="/kitchen"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`mt-2 rounded-full px-4 py-2 text-center text-base font-semibold text-white transition-colors ${
                    isActive("/kitchen")
                      ? "bg-[var(--coffee-brown-dark)]"
                      : "bg-[var(--coffee-brown)] hover:bg-[var(--coffee-brown-dark)]"
                  }`}
                >
                  Kitchen Dashboard
                </Link>
              )}
              {/* Mobile Auth Section */}
              {user ? (
                <div className="mt-2 flex justify-center">
                  <ProfileDropdown
                    user={user}
                    onSignOut={signOut}
                    userAvatarAnimation={userAvatarAnimation}
                    onSignOutSuccess={handleSignOutSuccess}
                    onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
                  />
                </div>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mt-2 rounded-full px-4 py-2 text-center text-base font-semibold text-[var(--coffee-brown)] border-2 border-[var(--coffee-brown)] hover:bg-[var(--coffee-brown)] hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={handleToastClose}
          position={toast.position || "center"}
          autoClose={toast.autoClose !== undefined ? toast.autoClose : false}
        />
      )}
    </nav>
  );
}
