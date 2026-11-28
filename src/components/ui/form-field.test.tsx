import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FormField } from "./form-field";
import { Input } from "./input";

describe("FormField", () => {
  it("links the error and hint to the control for assistive technology", () => {
    render(
      <FormField
        id="email"
        label="Email"
        errors={["Enter a valid email address."]}
        hint="We never share it."
      >
        {(control) => <Input {...control} name="email" />}
      </FormField>,
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email address. We never share it.");
  });

  it("is valid when there is no error", () => {
    render(
      <FormField id="name" label="Name">
        {(control) => <Input {...control} />}
      </FormField>,
    );
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid");
  });
});
