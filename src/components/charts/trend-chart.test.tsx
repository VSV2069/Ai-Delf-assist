import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { niceTicks, TrendChart } from "./trend-chart";

describe("niceTicks", () => {
  it("uses clean steps, and whole steps for counts", () => {
    expect(niceTicks(92)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(3.4)).toEqual([0, 1, 2, 3, 4]);
    expect(niceTicks(2)).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(niceTicks(2, true)).toEqual([0, 1, 2]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe("TrendChart", () => {
  const points = [
    { key: "a", label: "19 Nov", value: 70 },
    { key: "b", label: "26 Nov", value: null },
    { key: "c", label: "28 Nov", value: 92 },
  ];

  it("reads values with the arrow keys and keeps every value in a table", () => {
    render(<TrendChart kind="line" title="Speaking pace" unit="wpm" points={points} />);
    const group = screen.getByRole("group", { name: /Speaking pace \(wpm\)/ });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByText("19 Nov: 70 wpm")).toBeInTheDocument();
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByText("26 Nov: no data")).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(within(table).getByText("—")).toBeInTheDocument();
  });

  it("labels the latest value and a reference line", () => {
    render(
      <TrendChart
        kind="column"
        title="Share"
        unit="%"
        yMax={100}
        reference={{ value: 60, label: "Aim: 60 %" }}
        points={points}
      />,
    );
    expect(screen.getByText("Aim: 60 %")).toBeInTheDocument();
    expect(screen.getAllByText("92").length).toBeGreaterThan(0);
  });
});
