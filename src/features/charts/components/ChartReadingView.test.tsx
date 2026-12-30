// @vitest-environment jsdom
// The reading view is only a view: these check what it shows for each phase, that the timer is not
// announced, and that axe finds no violations in the markup (it cannot judge colour contrast in jsdom).
import { act, cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChartReadingView, type ReadingOutputs } from "./ChartReadingView";

const none: ReadingOutputs = { table: false, visual: false, navigable: false, audio: false };
const all: ReadingOutputs = { table: true, visual: true, navigable: true, audio: true };
const file = new File(["x"], "stacked.png", { type: "image/png" });

describe("ChartReadingView", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:picture");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the chosen picture with a name that says what it is", () => {
    render(<ChartReadingView file={file} phase="reading" outputs={none} />);
    expect(screen.getByRole("img", { name: /chart picture you chose: stacked\.png/i })).toBeTruthy();
  });

  it("lists what will be made, all waiting, while reading", () => {
    render(<ChartReadingView file={file} phase="reading" outputs={none} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Data table waiting for the reading",
      "Visual chart waiting for the reading",
      "Navigable chart waiting for the reading",
      "Audio waiting for the reading",
    ]);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("counts seconds visibly but never as a live region", () => {
    const { container } = render(<ChartReadingView file={file} phase="reading" outputs={none} />);
    act(() => void vi.advanceTimersByTime(3000));
    const timer = container.querySelector(".charts-reading__timer");
    expect(timer?.textContent).toBe("3 s");
    expect(timer?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("[aria-live], [role=status], [role=alert]")).toBeNull();
  });

  it("links each result once it is ready", () => {
    render(<ChartReadingView file={file} phase="done" rows={5} columns={3} outputs={all} />);
    expect(screen.getByText(/Read 5 rows and 3 columns/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Data table" }).getAttribute("href")).toBe("#chart-data-heading");
    expect(screen.getByRole("link", { name: "Audio" }).getAttribute("href")).toBe("#chart-audio");
  });

  it("does not link a result that was not made", () => {
    render(<ChartReadingView file={file} phase="done" rows={2} columns={2} outputs={{ ...all, navigable: false }} />);
    expect(screen.queryByRole("link", { name: "Navigable chart" })).toBeNull();
    expect(screen.getByText(/Navigable chart/)).toBeTruthy();
  });

  it("says nothing was made when the read failed", () => {
    render(<ChartReadingView file={file} phase="failed" outputs={none} />);
    expect(screen.getAllByText("not made")).toHaveLength(4);
  });

  it("waits for the person's choice before anything is sent", () => {
    render(<ChartReadingView file={file} phase="waiting" outputs={none} />);
    expect(screen.getByText(/Nothing is sent until you do/)).toBeTruthy();
  });

  it("has no axe violations in any phase", async () => {
    vi.useRealTimers();
    for (const phase of ["waiting", "reading", "done", "failed"] as const) {
      const { container, unmount } = render(
        <ChartReadingView file={file} phase={phase} rows={2} columns={2} outputs={phase === "done" ? all : none} />
      );
      const results = await axe.run(container);
      expect(results.violations.map((v) => v.id), phase).toEqual([]);
      unmount();
    }
  });
});
