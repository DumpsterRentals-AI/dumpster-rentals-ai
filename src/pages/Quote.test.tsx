import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Quote from "./Quote";

describe("Quote page", () => {
  it("shows the quote form under a Check Your Price heading, from the top of the page", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <MemoryRouter>
        <Quote />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: /check your price/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/delivery address/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /get my instant quote/i })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
