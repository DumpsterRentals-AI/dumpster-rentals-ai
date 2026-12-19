import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HeroSection from "./HeroSection";

const renderHero = () =>
  render(
    <MemoryRouter>
      <HeroSection />
    </MemoryRouter>,
  );

describe("HeroSection", () => {
  it("offers one Check Your Price button that opens the quote page", () => {
    renderHero();
    expect(screen.getByRole("link", { name: /check your price/i })).toHaveAttribute("href", "/quote");
  });

  it("does not carry the quote form", () => {
    renderHero();
    expect(screen.queryByText(/get an instant price/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/delivery address/i)).not.toBeInTheDocument();
  });
});
