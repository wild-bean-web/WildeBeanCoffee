"use client";

import { usePathname } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { useHolidayModule } from "@/lib/useHolidayModule";

const loadHolidayChrome = () => import("@/components/holiday/HolidayChrome");

/**
 * Hides site chrome on /digitalmenu/* so TV displays are edge-to-edge in the viewport.
 */
export default function AppChrome({ children }) {
  const pathname = usePathname();
  const HolidayChrome = useHolidayModule(loadHolidayChrome);
  const isDigitalMenu = pathname?.startsWith("/digitalmenu");
  const isStaffSpecials = pathname === "/specials" || pathname?.startsWith("/specials/");

  if (isDigitalMenu) {
    return (
      <div className="fixed inset-0 z-[200] flex h-screen w-screen flex-col overflow-hidden bg-black">
        {children}
      </div>
    );
  }

  // Staff recipe lookup: no customer nav/footer so phones can bookmark a clean view.
  if (isStaffSpecials) {
    return (
      <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
    );
  }

  return (
    <>
      <Nav />
      {/* eslint-disable-next-line react-hooks/static-components */}
      {HolidayChrome ? <HolidayChrome /> : null}
      <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
      <Footer />
    </>
  );
}
