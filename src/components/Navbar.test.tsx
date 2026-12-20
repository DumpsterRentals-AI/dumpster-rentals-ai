import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Navbar from "@/components/Navbar";

const RENTAL_LINKS = [
  ["How it Works", "/how-it-works"],
  ["Roll Off Dumpster Sizes", "/dumpster-sizes"],
  ["Roll Off Dumpster Prices", "/dumpster-prices"],
];

const linksIn = (el: HTMLElement) =>
  within(el)
    .getAllByRole("link")
    .map((a) => [a.textContent?.trim(), a.getAttribute("href")]);

const mainNav = () => screen.getByRole("navigation", { name: "Main" });
const rentals = () => within(mainNav()).getByRole("button", { name: "Temporary Rentals" });

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("menu bar", () => {
  it("has a Temporary Rentals button where the Dumpster Sizes link was", () => {
    render(<Navbar />);

    const top = Array.from(mainNav().querySelectorAll("ul > li > a, ul > li > button")).map((el) =>
      el.textContent?.trim(),
    );
    expect(top).toEqual(["Check Your Price", "Size Helper", "Temporary Rentals", "Job Type", "FAQs", "Contact"]);
    expect(within(mainNav()).queryByRole("link", { name: "Dumpster Sizes" })).toBeNull();
  });

  it("keeps the list closed until the button is used", () => {
    render(<Navbar />);

    expect(rentals()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "How it Works" })).toBeNull();
  });

  it("opens the three pages in order, and closes again", () => {
    render(<Navbar />);

    fireEvent.click(rentals());
    expect(rentals()).toHaveAttribute("aria-expanded", "true");
    const list = document.getElementById(rentals().getAttribute("aria-controls") ?? "");
    expect(list).not.toBeNull();
    expect(linksIn(list as HTMLElement)).toEqual(RENTAL_LINKS);

    fireEvent.click(rentals());
    expect(rentals()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "How it Works" })).toBeNull();
  });

  it("closes on Escape", () => {
    render(<Navbar />);

    fireEvent.click(rentals());
    fireEvent.keyDown(screen.getByRole("link", { name: "How it Works" }), { key: "Escape" });

    expect(rentals()).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the page being shown", () => {
    window.history.pushState({}, "", "/dumpster-prices");
    render(<Navbar />);

    fireEvent.click(rentals());

    expect(screen.getByRole("link", { name: "Roll Off Dumpster Prices" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "How it Works" })).not.toHaveAttribute("aria-current");
  });

  it("marks the sizes page on a single size's page too", () => {
    window.history.pushState({}, "", "/dumpster-sizes/20-yard");
    render(<Navbar />);

    fireEvent.click(rentals());

    expect(screen.getByRole("link", { name: "Roll Off Dumpster Sizes" })).toHaveAttribute("aria-current", "page");
  });

  it("has one button, Order Online, that opens the cart", () => {
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "Order Online" })).toHaveAttribute("href", "/cart");
    expect(screen.queryByRole("link", { name: "Get Support" })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Email / })).toBeNull();
  });
});

describe("phone menu", () => {
  it("lists the three pages under Temporary Rentals", () => {
    render(<Navbar />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const panel = screen.getByRole("dialog");
    const group = within(panel).getByRole("group", { name: "Temporary Rentals" });

    expect(linksIn(group)).toEqual(RENTAL_LINKS);
    expect(within(panel).queryByRole("link", { name: "Dumpster Sizes" })).toBeNull();
  });

  it("closes when a page is chosen", () => {
    render(<Navbar />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const link = within(screen.getByRole("dialog")).getByRole("link", { name: "How it Works" });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
