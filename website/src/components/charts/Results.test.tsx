// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import Results from "./Results";
import { downloadStudy } from "../../studies/network-comparison/data";

vi.mock("../../studies/network-comparison/data", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../studies/network-comparison/data")
  >()),
  downloadStudy: vi.fn(),
}));
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});
afterEach(cleanup);
function numericalTable() {
  fireEvent.click(screen.getByText("Numerical table"));
  return within(screen.getByRole("table"));
}
describe("Results explorer", () => {
  it("keeps method and direction filters aligned with the numerical results", () => {
    render(<Results />);
    const table = numericalTable();
    expect(table.getByText("941.43")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ethernet" }));
    expect(table.queryByText("941.43")).toBeNull();
    fireEvent.change(screen.getByLabelText("Direction"), {
      target: { value: "reverse" },
    });
    expect(table.queryByText("Forward")).toBeNull();
    expect(table.getByText("807.65")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Throughput view"), {
      target: { value: "range" },
    });
    expect(table.getByText("564.19")).toBeTruthy();
    expect(table.getByText("928.89")).toBeTruthy();
  });
  it("shows observed zeros and explicitly marks inapplicable ICMP", () => {
    render(<Results />);
    fireEvent.click(screen.getByRole("button", { name: "ICMP latency" }));
    const table = numericalTable();
    const ssh = table.getByRole("rowheader", { name: "SSH" }).closest("tr")!;
    expect(within(ssh).getAllByText("N/A")).toHaveLength(6);
    expect(table.getAllByText("0.00")).toHaveLength(3);
  });
  it("explains cumulative timing and exposes public exports", () => {
    render(<Results />);
    fireEvent.click(screen.getByRole("button", { name: "HTTP timing" }));
    expect(numericalTable().getByText("0.367")).toBeTruthy();
    expect(
      screen.getByText(
        /Tunnel establishment and SSH authentication are excluded/,
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /as CSV/ }));
    fireEvent.click(screen.getByRole("button", { name: /as JSON/ }));
    expect(downloadStudy).toHaveBeenCalledWith("csv");
    expect(downloadStudy).toHaveBeenCalledWith("json");
  });
});
