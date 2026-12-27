"use client";

import { ConfirmAlertProvider } from "@/context/ConfirmAlertContext";
import { HolidayThemeProvider } from "@/context/HolidayThemeContext";
import KitchenOrderAlertHost from "@/components/KitchenOrderAlertHost";

export default function Providers({ children }) {
  return (
    <ConfirmAlertProvider>
      <HolidayThemeProvider>
        {children}
        <KitchenOrderAlertHost />
      </HolidayThemeProvider>
    </ConfirmAlertProvider>
  );
}
