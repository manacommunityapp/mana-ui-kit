import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { CardContent, CardFooter, CardHeader } from "./index";

/** The padding classes on the rendered element, in order. */
function padding(element: ReactElement): string {
  const classes = /class="([^"]*)"/.exec(renderToStaticMarkup(element))?.[1] ?? "";
  return classes
    .split(/\s+/)
    .filter((name) => /^(?:\w+:)?p[xytblr]?-/.test(name))
    .join(" ");
}

describe("card section padding", () => {
  it("keeps the defaults when the caller sets no padding", () => {
    expect(padding(<CardContent />)).toBe("p-5 pt-0");
    expect(padding(<CardContent className="space-y-3" />)).toBe("p-5 pt-0");
    expect(padding(<CardHeader />)).toBe("p-5 pb-3");
    expect(padding(<CardFooter />)).toBe("p-5 pt-4");
  });

  it.each(["p-0", "p-3", "p-4", "p-5", "p-6", "p-8", "p-[18px]"])("uses only the caller's %s", (own) => {
    expect(padding(<CardContent className={`space-y-3 ${own}`} />)).toBe(own);
    expect(padding(<CardHeader className={own} />)).toBe(own);
    expect(padding(<CardFooter className={own} />)).toBe(own);
  });

  it("drops only the default for the side the caller sets", () => {
    expect(padding(<CardContent className="pt-6" />)).toBe("p-5 pt-6");
    expect(padding(<CardContent className="py-4" />)).toBe("p-5 py-4");
    expect(padding(<CardContent className="px-3" />)).toBe("p-5 pt-0 px-3");
    expect(padding(<CardHeader className="pb-0" />)).toBe("p-5 pb-0");
  });

  it("keeps the defaults under responsive padding and is not misled by similar names", () => {
    expect(padding(<CardContent className="sm:p-6" />)).toBe("p-5 pt-0 sm:p-6");
    expect(padding(<CardContent className="gap-4 top-0 group-p-1" />)).toBe("p-5 pt-0");
  });
});
