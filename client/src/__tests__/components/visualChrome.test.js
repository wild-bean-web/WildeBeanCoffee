import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import ImageComingSoon from "@/components/ImageComingSoon";
import SocialMediaGallery from "@/components/SocialMediaGallery";
import AppChrome from "@/components/AppChrome";
import Providers from "@/components/Providers";
import { SOCIAL_MEDIA_LINKS } from "@/lib/socialMediaLinks";

jest.mock("framer-motion", () => {
  const React = require("react");
  const cache = {};
  const passthrough = (tag) => {
    if (!cache[tag]) {
      cache[tag] = React.forwardRef(
        (
          { children, initial, animate, exit, transition, whileInView, viewport, whileHover, whileTap, ...props },
          ref,
        ) => React.createElement(tag, { ...props, ref }, children),
      );
    }
    return cache[tag];
  };
  return {
    AnimatePresence: ({ children }) => children,
    motion: new Proxy({}, { get: (_, tag) => passthrough(tag) }),
  };
});

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt }) => <img alt={alt} />,
}));

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(() => "/"),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  }),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

jest.mock("@/components/Nav", () => ({
  __esModule: true,
  default: () => <nav>Site nav</nav>,
}));

jest.mock("@/components/Footer", () => ({
  __esModule: true,
  default: () => <footer>Site footer</footer>,
}));

jest.mock("@/components/CookieNotice", () => ({
  __esModule: true,
  default: () => <div>Cookie notice</div>,
}));

describe("Image coming soon", () => {
  it("shows the placeholder label", () => {
    const { rerender } = render(<ImageComingSoon />);
    expect(screen.getByRole("img", { name: "Image Coming Soon" })).toBeInTheDocument();
    expect(screen.getByText("Product photography in progress")).toBeInTheDocument();

    rerender(<ImageComingSoon label="Bag photo coming soon" compact />);
    expect(screen.getByRole("img", { name: "Bag photo coming soon" })).toBeInTheDocument();
    expect(screen.queryByText("Product photography in progress")).not.toBeInTheDocument();
  });
});

describe("Social media gallery", () => {
  it("shows the follow heading and an Instagram link", () => {
    render(<SocialMediaGallery />);
    expect(screen.getByRole("heading", { name: "Follow Us" })).toBeInTheDocument();
    const instagram = screen.getAllByRole("link").find((link) => link.getAttribute("href") === SOCIAL_MEDIA_LINKS.instagram);
    expect(instagram).toBeTruthy();
  });
});

describe("App chrome", () => {
  it("keeps the site frame, and drops it on the digital menu and staff specials", () => {
    usePathname.mockReturnValue("/");
    const { rerender } = render(<AppChrome>Home</AppChrome>);
    expect(screen.getByText("Site nav")).toBeInTheDocument();
    expect(screen.getByText("Site footer")).toBeInTheDocument();
    expect(screen.queryByText("Cookie notice")).not.toBeInTheDocument();
    expect(screen.getByText("Home")).toBeInTheDocument();

    usePathname.mockReturnValue("/digitalmenu/coffee");
    rerender(<AppChrome>Menu board</AppChrome>);
    expect(screen.getByText("Menu board")).toBeInTheDocument();
    expect(screen.queryByText("Site nav")).not.toBeInTheDocument();

    usePathname.mockReturnValue("/specials");
    rerender(<AppChrome>Recipes</AppChrome>);
    expect(screen.getByText("Recipes")).toBeInTheDocument();
    expect(screen.queryByText("Site nav")).not.toBeInTheDocument();
    expect(screen.queryByText("Site footer")).not.toBeInTheDocument();
  });
});

describe("Providers", () => {
  it("renders the page inside the app providers", () => {
    render(
      <Providers>
        <p>Page body</p>
      </Providers>,
    );
    expect(screen.getByText("Page body")).toBeInTheDocument();
  });
});
