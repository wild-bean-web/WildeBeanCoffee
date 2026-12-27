import { filterMenuItemsByName } from "@/lib/menuSearch";

const items = [
  { name: "Latte", section: "Coffee & Espresso" },
  { name: "Iced Latte", section: "Coffee & Espresso" },
  { name: "Hot Chocolate", section: "Coffee & Espresso" },
  { name: "Matcha Honey Glow", section: "Tea" },
  { name: "Hot Water Traveler (HOT)", section: "Catering" },
];

describe("menu name search", () => {
  it("returns every item when the query is empty", () => {
    expect(filterMenuItemsByName(items, "  ")).toEqual(items);
  });

  it("matches a partial name and a small typo", () => {
    expect(filterMenuItemsByName(items, "lat").map((item) => item.name)).toEqual([
      "Latte",
      "Iced Latte",
    ]);
    expect(filterMenuItemsByName(items, "lattee").map((item) => item.name)).toEqual([
      "Latte",
      "Iced Latte",
    ]);
  });

  it("requires every word to match and ignores the description", () => {
    expect(filterMenuItemsByName(items, "hot choc").map((item) => item.name)).toEqual([
      "Hot Chocolate",
    ]);
    expect(
      filterMenuItemsByName(
        [{ name: "Latte", description: "vanilla syrup" }],
        "vanilla",
      ),
    ).toEqual([]);
  });
});
