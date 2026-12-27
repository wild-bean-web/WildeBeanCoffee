/**
 * Holiday theme switch. Change this in code when the season starts or ends.
 * There is no kitchen or website control for it.
 *
 * enabled: true turns the customer-page theme on.
 * autoOffAt: optional ISO date. After that moment the theme reports off
 * even if enabled is still true. Leave null to keep it on until the code changes.
 */
export const holidayThemeConfig = {
  enabled: false,
  autoOffAt: null,
};
