// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseStudy } from "./parse.ts";
import { compareMeans } from "../src/lib/statistics.ts";
import {
  study,
  serializeStudy,
} from "../src/studies/network-comparison/data.ts";

const read = (path: string) =>
  readFileSync(
    new URL("../../shareable_results/" + path, import.meta.url),
    "utf8",
  );
const summary = read("summary.md");
const packets = read("packet_comparison.md");

it("keeps generated data aligned with all public tables", () => {
  expect(study).toEqual(parseStudy(summary, packets));
});
it.each([
  ["wrong units", "Mean Mbps", "Mean MB/s"],
  ["invalid number", "941.43", "941.43?"],
  ["empty cell", "941.43", ""],
  ["impossible range", "941.05–941.55", "950.10–942.00"],
  ["duplicate method-direction", "wireguard | forward", "baseline | forward"],
  ["missing trial", "20/20", "19/20"],
  ["inconsistent loss", "0.00%", "0.14%"],
  ["out-of-order HTTP timing", "2.928", "9.928"],
  ["missing applicability note", "SSH local forwarding has no ICMP path.", ""],
])("rejects %s", (_, original, replacement) => {
  expect(() =>
    parseStudy(summary.replace(original, replacement), packets),
  ).toThrow();
});
it("rejects an unexpected packet evidence row", () => {
  expect(() =>
    parseStudy(summary, packets.replace("| 84 |", "| 90 |")),
  ).toThrow();
});
it("keeps ICMP inapplicability distinct from measured zero", () => {
  expect(study.icmp.find((row) => row.method === "ssh")).toMatchObject({
    status: "notApplicable",
    loss: null,
    replies: null,
    mean: null,
  });
  expect(study.icmp.find((row) => row.method === "baseline")).toMatchObject({
    status: "measured",
    loss: 0,
    replies: 150,
  });
});
it("exports approved metrics with definitions, units and source revision", () => {
  const csv = serializeStudy("csv");
  expect(csv).toContain('"icmp","ssh","","loss","","%","notApplicable"');
  expect(csv).toContain(
    '"tcp","baseline","forward","retained","100","%","derived"',
  );
  expect(csv).toContain(study.revision);
  expect(JSON.parse(serializeStudy("json"))).toEqual(study);
  for (const value of [csv, serializeStudy("json")])
    expect(value).not.toMatch(/127\.0\.0\.1|milestone_test|\.pcap/i);
});
it("computes signed percentages and rejects invalid denominators", () => {
  expect(compareMeans(50, 100, 50, 75)).toEqual({
    retained: 50,
    reduction: 50,
    asymmetry: 50,
  });
  expect(() => compareMeans(100, 0, 100, 100)).toThrow();
  for (const row of study.tcp) {
    const baseline = study.tcp.find(
      (r) => r.method === "baseline" && r.direction === row.direction,
    )!;
    const [forward, reverse] = ["forward", "reverse"].map(
      (d) =>
        study.tcp.find((r) => r.method === row.method && r.direction === d)!
          .mean,
    );
    expect(row.retained).toBeCloseTo((row.mean / baseline.mean) * 100, 10);
    expect(row.reduction).toBeCloseTo(100 - row.retained, 10);
    expect(row.asymmetry).toBeCloseTo((reverse / forward - 1) * 100, 10);
  }
});

function rows(path: string) {
  return read("redacted/" + path)
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(","));
}
const average = (values: number[]) =>
  values.reduce((sum, n) => sum + n, 0) / values.length;
const sd = (values: number[]) =>
  Math.sqrt(
    values.reduce((sum, n) => sum + (n - average(values)) ** 2, 0) /
      (values.length - 1),
  );
const round = (value: number, digits: number) => Number(value.toFixed(digits));
it("independently verifies all aggregate throughput values against the public redacted series", () => {
  const records = rows("tcp_throughput.csv");
  for (const t of study.tcp) {
    const values = records
      .filter((r) => r[0] === t.method && r[1] === t.direction)
      .map((r) => Number(r[2]));
    expect([
      values.length,
      values.length,
      ...[
        average(values),
        sd(values),
        Math.min(...values),
        Math.max(...values),
      ].map((v) => round(v, 2)),
    ]).toEqual([t.valid, t.saved, t.mean, t.sd, t.min, t.max]);
  }
});
it("independently verifies the measured RTT and HTTP means against the public redacted series", () => {
  const pings = rows("icmp_rtt.csv");
  for (const t of study.icmp.filter((t) => t.status === "measured")) {
    const values = pings
      .filter((r) => r[0] === t.method)
      .map((r) => Number(r[1]));
    expect([
      values.length,
      round(average(values), 3),
      round(sd(values), 3),
    ]).toEqual([t.replies, t.mean, t.sd]);
  }
  const timings = rows("http_elapsed_times.csv");
  for (const t of study.http) {
    const values = timings.filter((r) => r[0] === t.method);
    expect([
      values.length,
      ...[1, 2, 3].map((i) =>
        round(average(values.map((r) => Number(r[i]))), 3),
      ),
    ]).toEqual([t.valid, t.connect, t.ttfb, t.total]);
  }
});
