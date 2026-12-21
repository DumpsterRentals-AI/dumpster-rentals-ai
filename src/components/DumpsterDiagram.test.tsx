import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DumpsterDiagram from "./DumpsterDiagram";

const widthClasses = (el: Element) => [...el.classList].filter((name) => /^w-/.test(name));

describe("DumpsterDiagram width", () => {
  it("fills its container when no width is given", () => {
    render(<DumpsterDiagram yards={10} />);

    expect(widthClasses(screen.getByRole("img"))).toEqual(["w-full"]);
  });

  it("takes the width it is given in place of the full width", () => {
    // Two width classes on one element fight, and the stylesheet's order picks the winner, not the caller.
    render(<DumpsterDiagram yards={10} className="w-28 shrink-0" />);

    const drawing = screen.getByRole("img");
    expect(widthClasses(drawing)).toEqual(["w-28"]);
    expect(drawing).toHaveClass("shrink-0");
  });
});
