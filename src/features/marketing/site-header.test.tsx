import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("links the primary actions to the auth routes", () => {
    render(<SiteHeader />);
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(main).toBeInTheDocument();
    const startLinks = screen.getAllByRole("link", { name: "Start learning", hidden: true });
    expect(startLinks.every((link) => link.getAttribute("href") === "/sign-up")).toBe(true);
  });

  it("opens and closes the mobile menu", () => {
    render(<SiteHeader />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(screen.getByTestId("mobile-menu")).not.toBeVisible();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("mobile-menu")).toBeVisible();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("closes the mobile menu after choosing a link", () => {
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const mobileNav = screen.getByRole("navigation", { name: "Mobile" });
    fireEvent.click(mobileNav.querySelector('a[href="/#pricing"]')!);
    expect(screen.getByTestId("mobile-menu")).not.toBeVisible();
  });
});
