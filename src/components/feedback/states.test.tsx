import { render, screen } from "@testing-library/react";
import { BookOpenCheck } from "lucide-react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";

describe("feedback states", () => {
  it("empty state shows its title, description and action", () => {
    render(
      <EmptyState
        icon={BookOpenCheck}
        title="No sessions yet"
        description="Your first conversation will appear here."
        action={<button type="button">Start a lesson</button>}
      />,
    );
    expect(screen.getByRole("heading", { name: "No sessions yet" })).toBeInTheDocument();
    expect(screen.getByText("Your first conversation will appear here.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start a lesson" })).toBeInTheDocument();
  });

  it("error state is announced as an alert with a safe default message", () => {
    render(<ErrorState />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong");
    expect(alert).toHaveTextContent("Please try again");
  });

  it("loading state exposes an accessible status", () => {
    render(<LoadingState label="Connecting to your teacher…" />);
    expect(screen.getByRole("status", { name: "Connecting to your teacher…" })).toBeInTheDocument();
  });
});
