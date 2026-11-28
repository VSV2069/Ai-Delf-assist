import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Button", () => {
  it("fires onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Start learning</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Start learning" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled and busy while loading", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    );
    const button = screen.getByRole("button", { name: /saving/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders its child element when asChild is set", () => {
    render(
      <Button asChild>
        <a href="/sign-up">Start learning</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Start learning" });
    expect(link).toHaveAttribute("href", "/sign-up");
    expect(link).toHaveAttribute("data-slot", "button");
  });
});
