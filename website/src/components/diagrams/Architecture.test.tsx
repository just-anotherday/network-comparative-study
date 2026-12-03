// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Architecture, PacketEvidence } from "./Architecture";

afterEach(cleanup);

it("moves keyboard focus and the displayed protocol together", async () => {
  const user = userEvent.setup();
  render(<Architecture />);
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("tab", { name: "Ethernet" }),
  );
  await user.keyboard("{End}");
  expect(document.activeElement).toBe(
    screen.getByRole("tab", { name: "SSH forwarding", selected: true }),
  );
  expect(
    within(screen.getByRole("tabpanel")).getByText(/separate TCP connection/),
  ).toBeTruthy();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("tabpanel", { name: "Ethernet" })).toBeTruthy();
});

it("identifies the independent screenshot source on the SSH observation", () => {
  render(<PacketEvidence />);
  const link = screen.getByRole("link", {
    name: "Published source for ssh frame 84",
  });
  expect(link.closest("tr")?.textContent).toMatch(/screenshot/i);
  expect(link.getAttribute("href")).toContain("packet_comparison.md");
});
