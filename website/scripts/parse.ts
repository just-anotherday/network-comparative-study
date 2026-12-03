import { compareMeans } from "../src/lib/statistics.ts";
import {
  definitions,
  methods,
  revision,
  sourceRoot,
} from "../src/studies/network-comparison/schema.ts";
import type {
  Direction,
  Method,
  Packet,
  Ping,
  Study,
} from "../src/studies/network-comparison/schema.ts";

function requireValue(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
function numeric(cell: string, precision = 0) {
  const pattern = precision
    ? new RegExp("^\\d+\\.\\d{" + precision + "}$")
    : /^\d+$/;
  const n = Number(cell);
  requireValue(
    pattern.test(cell) && Number.isFinite(n),
    "Invalid published number: " + cell,
  );
  return n;
}
function pair(cell: string, delimiter: string, precision = 0) {
  const values = cell.split(delimiter);
  requireValue(values.length === 2, "Invalid count or range: " + cell);
  return values.map((value) => numeric(value, precision));
}
function methodKey(cell: string): Method {
  const method = methods.find((name) => name === cell);
  requireValue(method, "Unknown method: " + cell);
  return method;
}
function directionKey(cell: string): Direction {
  requireValue(
    cell === "forward" || cell === "reverse",
    "Unknown direction: " + cell,
  );
  return cell;
}
function coverage(actual: string[], expected: string[]) {
  requireValue(
    actual.length === expected.length &&
      expected.every((value) => actual.includes(value)),
    "Missing or duplicate study rows",
  );
}
function table(
  markdown: string,
  heading: string,
  headers: string[],
  file: string,
) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.indexOf(heading);
  requireValue(
    start >= 0 && lines.lastIndexOf(heading) === start,
    "Missing or repeated section " + heading,
  );
  const rows = [];
  for (let i = start + 1; i < lines.length && !lines[i].startsWith("#"); i++) {
    const line = lines[i].trim();
    if (!line.startsWith("|")) continue;
    requireValue(line.endsWith("|"), "Malformed table line " + (i + 1));
    const cells = line
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.trim());
    requireValue(
      cells.length === headers.length && cells.every(Boolean),
      "Malformed cells on line " + (i + 1),
    );
    rows.push({ cells, source: sourceRoot + file + "#L" + (i + 1) });
  }
  requireValue(
    rows[0]?.cells.every((name, i) => name === headers[i]),
    "Unexpected table header in " + heading,
  );
  requireValue(
    rows[1]?.cells.every((cell) => /^:?-{3,}:?$/.test(cell)),
    "Malformed table separator",
  );
  return rows.slice(2);
}
export function parseStudy(summary: string, packetText: string): Study {
  const tcp = table(
    summary,
    "## TCP throughput",
    [
      "Method",
      "Direction",
      "Valid / saved (20 planned)",
      "Mean Mbps",
      "Sample SD",
      "Range Mbps",
    ],
    "summary.md",
  ).map(({ cells, source }) => {
    const [valid, saved] = pair(cells[2], "/");
    const mean = numeric(cells[3], 2);
    const sd = numeric(cells[4], 2);
    const [min, max] = pair(cells[5], "–", 2);
    requireValue(
      valid === 20 && saved === 20 && min > 0 && min <= mean && mean <= max,
      "Invalid TCP row",
    );
    return {
      method: methodKey(cells[0]),
      direction: directionKey(cells[1]),
      valid,
      saved,
      mean,
      sd,
      min,
      max,
      source,
    };
  });
  coverage(
    tcp.map((r) => r.method + r.direction),
    methods.flatMap((m) => [m + "forward", m + "reverse"]),
  );
  function meanFor(method: Method, direction: Direction) {
    const row = tcp.find(
      (row) => row.method === method && row.direction === direction,
    );
    requireValue(row, "Missing reference mean");
    return row.mean;
  }
  const icmp: Ping[] = table(
    summary,
    "## ICMP round-trip time",
    [
      "Method",
      "Blocks",
      "Replies / sent",
      "Loss",
      "Mean RTT (ms)",
      "Sample SD (ms)",
    ],
    "summary.md",
  ).map(({ cells, source }) => {
    const [replies, sent] = pair(cells[2], "/");
    const blocks = numeric(cells[1]);
    requireValue(cells[3].endsWith("%"), "Missing loss unit");
    const loss = numeric(cells[3].slice(0, -1), 2);
    requireValue(
      blocks === 3 &&
        sent === blocks * 50 &&
        replies <= sent &&
        loss === Number(((100 * (sent - replies)) / sent).toFixed(2)),
      "Invalid ICMP counts",
    );
    return {
      method: methodKey(cells[0]),
      status: "measured",
      blocks,
      replies,
      sent,
      loss,
      mean: numeric(cells[4], 3),
      sd: numeric(cells[5], 3),
      source,
    };
  });
  coverage(
    icmp.map((r) => r.method),
    ["baseline", "wireguard", "tailscale"],
  );
  const note = summary
    .split(/\r?\n/)
    .findIndex((line) =>
      line.includes("SSH local forwarding has no ICMP path."),
    );
  requireValue(note >= 0, "Missing SSH ICMP applicability evidence");
  icmp.push({
    method: "ssh",
    status: "notApplicable",
    blocks: null,
    replies: null,
    sent: null,
    loss: null,
    mean: null,
    sd: null,
    source: sourceRoot + "summary.md#L" + (note + 1),
  });

  const http = table(
    summary,
    "## HTTP timing",
    [
      "Method",
      "Valid / saved (100 planned)",
      "Bytes",
      "Connect (ms)",
      "TTFB (ms)",
      "Total (ms)",
      "HTTP destination",
    ],
    "summary.md",
  ).map(({ cells, source }) => {
    const [valid, saved] = pair(cells[1], "/");
    const bytes = numeric(cells[2]);
    const [connect, ttfb, total] = cells
      .slice(3, 6)
      .map((cell) => numeric(cell, 3));
    requireValue(
      valid === 100 &&
        saved === 100 &&
        bytes === 63 &&
        connect <= ttfb &&
        ttfb <= total,
      "Invalid HTTP row",
    );
    return {
      method: methodKey(cells[0]),
      valid,
      saved,
      bytes,
      connect,
      ttfb,
      total,
      source,
    };
  });
  coverage(
    http.map((r) => r.method),
    [...methods],
  );
  const labels = new Map<string, Method>([
    ["Ethernet baseline", "baseline"],
    ["WireGuard", "wireguard"],
    ["Tailscale", "tailscale"],
    ["SSH local forwarding", "ssh"],
  ]);
  const packets: Packet[] = table(
    packetText,
    "# Ethernet packet visibility",
    [
      "Connection",
      "Frame",
      "Visible protocol",
      "Service or tunnel port",
      "Observation",
    ],
    "packet_comparison.md",
  ).map(({ cells, source }) => {
    const method = labels.get(cells[0]);
    requireValue(
      method && /^(TCP|UDP) \d+$/.test(cells[3]),
      "Invalid packet method or port",
    );
    return {
      method,
      frame: numeric(cells[1]),
      protocol: cells[2],
      port: cells[3],
      observation: cells[4],
      evidence: method === "ssh" ? "Reviewed screenshot" : "Combined capture",
      source,
    };
  });
  coverage(
    packets.map((row) => row.method + row.frame),
    ["baseline90", "baseline93", "wireguard854", "tailscale1218", "ssh84"],
  );
  return {
    revision,
    definitions,
    tcp: tcp.map((row) => ({
      ...row,
      ...compareMeans(
        row.mean,
        meanFor("baseline", row.direction),
        meanFor(row.method, "forward"),
        meanFor(row.method, "reverse"),
      ),
    })),
    icmp,
    http,
    packets,
  };
}
