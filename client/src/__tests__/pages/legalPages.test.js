import { render, screen } from "@testing-library/react";
import { LOYALTY_FREE_ITEM_MAX_PRE_TAX } from "@/lib/loyaltyConstants";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import RewardsTermsPage from "@/app/rewards/terms/page";
import AccessibilityPage from "@/app/accessibility/page";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        ({ children, initial, animate, exit, transition, ...props }, ref) =>
          React.createElement(tag, { ...props, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

function updatedToday() {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

describe("Privacy policy", () => {
  it("explains what is collected and how to reach the shop", () => {
    render(<PrivacyPage />);

    expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${updatedToday()}`)).toBeInTheDocument();
    expect(screen.getByText(/name, email address, phone number, and password/)).toBeInTheDocument();
    expect(screen.getAllByText(/shipping address/).length).toBeGreaterThan(0);
    expect(screen.getByText(/do not show a cookie consent banner/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clover's Privacy Policy" })).toHaveAttribute(
      "href",
      "https://www.clover.com/privacy-policy",
    );
    expect(screen.getByRole("link", { name: "info@wildbeancoffeeshop.com" })).toHaveAttribute(
      "href",
      "mailto:info@wildbeancoffeeshop.com",
    );
    expect(screen.getByRole("link", { name: "+1 227-280-7062" })).toHaveAttribute(
      "href",
      "tel:+12272807062",
    );
    expect(screen.getByRole("link", { name: "Location & Hours" })).toHaveAttribute("href", "/location");
    expect(screen.getByRole("link", { name: "Return to Home" })).toHaveAttribute("href", "/");
  });
});

describe("Terms of use", () => {
  it("states ordering, payment, eligibility, and how to get help", () => {
    render(<TermsPage />);

    expect(screen.getByRole("heading", { name: "Terms of Use" })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${updatedToday()}`)).toBeInTheDocument();
    expect(screen.getByText(/at least 18 years of age/)).toBeInTheDocument();
    expect(screen.getByText(/do not store your full payment card details/)).toBeInTheDocument();
    expect(screen.getByText(/Pickup orders: if something is wrong with your order/)).toBeInTheDocument();
    expect(screen.getByText(/Shipped beans: if your order is damaged, wrong, or delayed/)).toBeInTheDocument();
    expect(screen.getByText(/The rate charged at checkout is 6%/)).toBeInTheDocument();
    expect(screen.getByText(/may contain dairy, nuts, soy, and gluten/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "clover.com/terms" })).toHaveAttribute(
      "href",
      "https://www.clover.com/terms",
    );
    expect(screen.getByRole("link", { name: "clover.com/privacy-policy" })).toHaveAttribute(
      "href",
      "https://www.clover.com/privacy-policy",
    );
    expect(screen.getAllByRole("link", { name: "info@wildbeancoffeeshop.com" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Location" })).toHaveAttribute("href", "/location");
    expect(screen.getByRole("link", { name: "← Back to Home" })).toHaveAttribute("href", "/");
  });
});

describe("Accessibility statement", () => {
  it("gives a contact method for access barriers", () => {
    render(<AccessibilityPage />);
    expect(screen.getByRole("heading", { name: "Accessibility" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "info@wildbeancoffeeshop.com" })).toHaveAttribute(
      "href",
      "mailto:info@wildbeancoffeeshop.com",
    );
    expect(screen.getByRole("link", { name: "+1 227-280-7062" })).toHaveAttribute(
      "href",
      "tel:+12272807062",
    );
    expect(screen.getByText(/1532 Rockville Pike, Rockville, MD 20852/)).toBeInTheDocument();
  });
});

describe("Bean Stamps terms", () => {
  it("states who earns stamps and how a reward is capped", () => {
    render(<RewardsTermsPage />);

    expect(screen.getByRole("heading", { name: "Bean Stamps — Program Terms" })).toBeInTheDocument();
    expect(screen.getByText(`Last updated: ${updatedToday()}`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← Back to Bean Stamps" })).toHaveAttribute(
      "href",
      "/rewards",
    );
    expect(screen.getByText(/Guest checkout does not participate/)).toBeInTheDocument();
    expect(screen.getByText(/order total of at least \$10\.00/)).toBeInTheDocument();
    expect(screen.getByText(/later partial or full refunds do not remove/)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`up to \\$${LOYALTY_FREE_ITEM_MAX_PRE_TAX} off your pick`)),
    ).toBeInTheDocument();
    expect(screen.getByText(/one such reward per checkout/)).toBeInTheDocument();
    expect(screen.getByText(/no cash value/)).toBeInTheDocument();
  });
});
