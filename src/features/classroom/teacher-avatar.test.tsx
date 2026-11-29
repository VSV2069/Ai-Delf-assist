import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TeacherAvatar } from "./teacher-avatar";

describe("TeacherAvatar", () => {
  it("falls back to the labelled illustration when WebGL is unavailable (jsdom)", async () => {
    const onKindChange = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(
      <TeacherAvatar
        sessionId="s-1"
        preferred="three_d"
        stream={null}
        speaking={false}
        listening={false}
        interruptions={0}
        onKindChange={onKindChange}
      />,
    );
    expect(container.querySelector('[data-avatar="three_d"]')).not.toBeNull();
    await waitFor(() => expect(onKindChange).toHaveBeenLastCalledWith("illustrated"));
    expect(container.querySelector('[data-avatar="three_d"]')).toBeNull();
  });
});
