import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

async function loadBanner() {
  vi.resetModules();
  return (await import("./demo-banner")).DemoBanner;
}

describe("DemoBanner", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders nothing outside the local demo", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "");
    const DemoBanner = await loadBanner();
    const { container } = render(<DemoBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it("labels every page as simulated in demo mode", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "1");
    const DemoBanner = await loadBanner();
    render(<DemoBanner />);
    expect(screen.getByRole("note", { name: "Demo mode" })).toHaveTextContent(
      /simulated sample data, not real results/,
    );
  });
});
