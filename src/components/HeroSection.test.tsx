import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import HeroSection from "@/components/HeroSection";

const show = () =>
  render(
    <MemoryRouter>
      <HeroSection />
    </MemoryRouter>,
  );

describe("home page first screen", () => {
  it("leads to the quote page with one button", () => {
    show();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "The easiest way to rent a dumpster for your project.",
    );
    expect(screen.getByRole("link", { name: "Check Your Price" })).toHaveAttribute("href", "/quote");
  });

  it("has no quote form of its own", () => {
    show();

    expect(screen.queryByRole("group", { name: "Waste type" })).not.toBeInTheDocument();
    expect(screen.queryByText(/delivery address/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("still points to the size helper", () => {
    show();

    expect(screen.getByRole("link", { name: /Use the size helper/ })).toHaveAttribute("href", "/size-helper");
  });
});
