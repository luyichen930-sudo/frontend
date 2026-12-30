// @vitest-environment jsdom
// The Audio Charts page leads with a picture that is being read, and keeps the other ways in
// (example data, CSV, specification) behind one disclosure; without a picture it is unchanged.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../../lib/api", () => ({ apiFetch: vi.fn(), apiUpload: vi.fn(), publicFetch: vi.fn() }));
vi.mock("../../../lib/guest", () => ({ guestFetch: vi.fn() }));
vi.mock("../../../auth/AuthProvider", () => ({ useAuth: () => ({ user: { id: "u" } }) }));
vi.mock("../olli/OlliView", () => ({ default: () => null }));
// recharts is an ES module the test runner cannot load, and nothing here looks at the drawing.
vi.mock("../components/VisualChart", () => ({ default: () => null }));

import { publicFetch } from "../../../lib/api";
import Charts from "./Charts";

const picture = () => new File([new Uint8Array([137, 80, 78, 71])], "stacked.png", { type: "image/png" });

function renderPage(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: "/charts", state }]}>
      <Charts />
    </MemoryRouter>
  );
}

describe("Audio Charts page", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:picture");
    URL.revokeObjectURL = vi.fn();
    vi.mocked(publicFetch).mockResolvedValue({ local: false, llm: true, mode: "llm" });
  });
  afterEach(() => cleanup());

  it("without a picture shows the presets first, as before", async () => {
    renderPage();
    expect(await screen.findByRole("heading", { name: "Chart type & preset" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Your chart picture" })).toBeNull();
    expect(document.querySelector("details.charts-fold")).toBeNull();
  });

  it("with a picture from /create leads with the picture and what it will make", async () => {
    renderPage({ file: picture(), choice: "ai" });
    expect(await screen.findByRole("heading", { name: "Your chart picture" })).toBeTruthy();
    expect(screen.getByRole("img", { name: /stacked\.png/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "What this makes" })).toBeTruthy();
  });

  it("with a picture, puts the other ways in behind one disclosure that starts closed", async () => {
    renderPage({ file: picture(), choice: "ai" });
    const summary = await screen.findByText("Use example data, a CSV or a specification instead");
    const fold = summary.closest("details") as HTMLDetailsElement;
    expect(fold.open).toBe(false);
    expect(fold.querySelector("h2")?.textContent).toBe("Chart type & preset");
  });
});
