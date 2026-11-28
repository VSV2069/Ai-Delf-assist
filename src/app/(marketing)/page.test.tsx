import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NAV_LINKS, PRICING_PLANS, SECTION_IDS } from "@/features/marketing/content";
import { SiteFooter } from "@/features/marketing/site-footer";

import LandingPage from "./page";

describe("landing page", () => {
  it("has a single h1 with the product headline", () => {
    render(<LandingPage />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Meet Your Personal AI French Teacher.");
  });

  it("renders every section a navigation link points to", () => {
    const { container } = render(
      <>
        <LandingPage />
        <SiteFooter />
      </>,
    );
    for (const id of Object.values(SECTION_IDS)) {
      expect(container.querySelector(`#${id}`), `section #${id}`).not.toBeNull();
    }
    for (const link of NAV_LINKS) {
      const id = link.href.split("#")[1];
      expect(container.querySelector(`#${id}`), `nav target ${link.href}`).not.toBeNull();
    }
    const footerAnchors = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('a[href^="/#"]'),
    );
    for (const anchor of footerAnchors) {
      const id = anchor.getAttribute("href")!.slice(2);
      expect(container.querySelector(`#${id}`), `link ${anchor.textContent}`).not.toBeNull();
    }
  });

  it("points both hero CTAs somewhere real", () => {
    render(<LandingPage />);
    expect(screen.getAllByRole("link", { name: /Start Learning/ })[0]).toHaveAttribute(
      "href",
      "/sign-up",
    );
    expect(screen.getByRole("link", { name: /Explore AI Classroom/ })).toHaveAttribute(
      "href",
      `#${SECTION_IDS.classroom}`,
    );
  });

  it("labels demo content and the exam disclaimer", () => {
    render(<LandingPage />);
    expect(screen.getByText("Scripted demo")).toBeInTheDocument();
    expect(screen.getByText("Example data")).toBeInTheDocument();
    expect(screen.getAllByText(/not official DELF or DALF results/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Paid plans are not on sale yet/)).toBeInTheDocument();
  });

  it("highlights exactly one pricing plan", () => {
    expect(PRICING_PLANS.filter((plan) => plan.highlighted)).toHaveLength(1);
  });
});
