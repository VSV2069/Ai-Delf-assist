import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SignInPage from "./page";

describe("sign-in page without Supabase credentials", () => {
  it("explains what is missing instead of showing a form that cannot work", () => {
    render(<SignInPage />);
    expect(
      screen.getByText("Accounts aren’t available on this deployment yet"),
    ).toBeInTheDocument();
    expect(screen.getByText("NEXT_PUBLIC_SUPABASE_URL")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign in" })).not.toBeInTheDocument();
  });
});
