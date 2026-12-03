import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("publication, charts, downloads and navigation at the Pages path", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith("http://127.0.0.1") && r.status() >= 400)
      errors.push(r.url());
  });
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Comparing WireGuard",
  );
  if (info.project.name === "desktop")
    expect(
      (await page.locator("article").boundingBox())!.width,
    ).toBeGreaterThan(700);
  for (const theme of ["light", "dark"]) {
    if (theme === "dark")
      await page.getByRole("button", { name: "Use dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: "test-results/" + info.project.name + "-" + theme + ".png",
    });
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
  await page.getByRole("link", { name: "Explore results" }).click();
  await expect(page).toHaveURL(/#results$/);
  await page.getByLabel("Throughput view").selectOption("retained");
  await page.locator("#results summary").click();
  await expect(page.locator("#results table")).toContainText("100.0");
  await page.locator("#results .recharts-wrapper").scrollIntoViewIfNeeded();
  await page
    .locator("#results .recharts-wrapper")
    .hover({ position: { x: 110, y: 100 } });
  await page
    .locator("#results .results-panel")
    .screenshot({ path: "test-results/" + info.project.name + "-results.png" });
  await page.getByRole("button", { name: "ICMP latency" }).click();
  await expect(page.locator("#results table")).toContainText("N/A");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download public results as JSON" })
    .click();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);
  const tab = page.getByRole("tab", { name: "Ethernet", exact: true });
  await tab.focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "SSH forwarding" })).toBeFocused();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});
