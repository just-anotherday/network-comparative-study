import { useState } from "react";
import {
  Activity,
  ArrowLeftRight,
  ChevronDown,
  Download,
  Timer,
} from "lucide-react";
import { study, downloadStudy } from "../../studies/network-comparison/data";
import {
  methods,
  sourceRoot,
  type Method,
  type Direction,
} from "../../studies/network-comparison/schema";
import ComparisonChart, { type PlotRow, type Series } from "./ComparisonChart";
import "./results.css";

const names: Record<Method, string> = {
  baseline: "Ethernet",
  wireguard: "WireGuard",
  tailscale: "Tailscale",
  ssh: "SSH",
};
const modes = [
  { key: "tcp", label: "TCP throughput", Icon: ArrowLeftRight },
  { key: "icmp", label: "ICMP latency", Icon: Activity },
  { key: "http", label: "HTTP timing", Icon: Timer },
] as const;
type Mode = (typeof modes)[number]["key"];
const tcpViews = {
  mean: [
    "Mean throughput",
    "Receiver throughput in decimal Mbps. Whiskers show one sample standard deviation above and below the mean across valid trials.",
  ],
  sd: [
    "Throughput variability",
    "Sample standard deviation across valid trials, calculated using the n − 1 divisor. A larger value indicates greater observed variation.",
  ],
  range: [
    "Observed throughput range",
    "Each floating bar spans the lowest and highest published receiver rates. Narrow ranges may be smaller than one screen pixel. Exact endpoints appear in the numerical table.",
  ],
  retained: [
    "Throughput retained",
    "Derived from rounded published means. Retained throughput = 100 × method mean ÷ Ethernet mean in the same direction.",
  ],
  reduction: [
    "Throughput reduction",
    "Derived from rounded published means. Reduction = 100 × (Ethernet mean − method mean) ÷ Ethernet mean in the same direction.",
  ],
  asymmetry: [
    "Directional asymmetry",
    "Derived from rounded published means. Asymmetry = 100 × (reverse mean − forward mean) ÷ forward mean for each method. Positive values indicate higher reverse throughput.",
  ],
} as const;
type TcpView = keyof typeof tcpViews;
const directions = ["forward", "reverse"] as const;
const dirLabel = { forward: "Forward", reverse: "Reverse" };
const f = (n: number | null, digits: number) =>
  n == null ? "Missing" : n.toFixed(digits);
type TableRow = (string | number)[];
interface Panel {
  title: string;
  description: string;
  unit: string;
  digits: number;
  series: Series[];
  data: PlotRow[];
  headers: string[];
  rows: TableRow[];
}

function tcpPanel(
  view: TcpView,
  chosen: Method[],
  direction: Direction | "both",
): Panel {
  const dirs = directions.filter(
    (d) => direction === "both" || direction === d,
  );
  const asym = view === "asymmetry";
  const percent = ["retained", "reduction", "asymmetry"].includes(view);
  const unit = percent ? "%" : "Mbps";
  const digits = 2;
  const rows: TableRow[] = [];
  const data = chosen.map((method) => {
    const row: PlotRow = { label: names[method] };
    for (const d of asym ? (["reverse"] as const) : dirs) {
      const rec = study.tcp.find(
        (r) => r.method === method && r.direction === d,
      )!;
      if (asym) {
        row.asymmetry = rec.asymmetry;
        const forward = study.tcp.find(
          (r) => r.method === method && r.direction === "forward",
        )!;
        rows.push([
          names[method],
          f(forward.mean, 2),
          f(rec.mean, 2),
          f(rec.asymmetry, digits),
          `${forward.valid} / ${rec.valid}`,
        ]);
      } else {
        row[d] = view === "range" ? [rec.min, rec.max] : rec[view];
        row[d + "Sd"] = rec.sd;
        rows.push([
          names[method],
          dirLabel[d],
          ...(view === "range"
            ? [f(rec.min, 2), f(rec.max, 2)]
            : view === "mean"
              ? [f(rec.mean, 2), f(rec.sd, 2)]
              : [f(rec[view], digits)]),
          `${rec.valid} / ${rec.saved}`,
        ]);
      }
    }
    return row;
  });
  const headers = asym
    ? [
        "Method",
        "Forward (Mbps)",
        "Reverse (Mbps)",
        "Asymmetry (%)",
        "Trials (F / R)",
      ]
    : [
        "Method",
        "Direction",
        ...(view === "mean"
          ? ["Mean (Mbps)", "Sample SD (Mbps)"]
          : view === "range"
            ? ["Minimum (Mbps)", "Maximum (Mbps)"]
            : [`${tcpViews[view][0]} (${unit})`]),
        "Valid / saved",
      ];
  const series = asym
    ? [{ key: "asymmetry", label: "Reverse relative to forward" }]
    : dirs.map((d) => ({
        key: d,
        label: dirLabel[d],
        colorIndex: directions.indexOf(d),
        errorKey: view === "mean" ? d + "Sd" : undefined,
      }));
  return {
    title: tcpViews[view][0],
    description: tcpViews[view][1],
    unit,
    digits,
    series,
    data,
    headers,
    rows,
  };
}

function icmpPanel(chosen: Method[], loss: boolean): Panel {
  const unit = loss ? "%" : "ms";
  const rows: TableRow[] = [];
  const data: PlotRow[] = [];
  for (const r of study.icmp.filter((r) =>
    chosen.includes(r.method as Method),
  )) {
    const label = names[r.method as Method];
    const na = r.status === "notApplicable";
    const display = (n: number | null, digits: number) =>
      na ? "N/A" : f(n, digits);
    if (!na) data.push({ label, value: loss ? r.loss : r.mean, sd: r.sd });
    rows.push([
      label,
      display(r.blocks, 0),
      display(r.replies, 0),
      display(r.sent, 0),
      display(r.loss, 2),
      display(r.mean, 3),
      display(r.sd, 3),
    ]);
  }
  return {
    title: loss ? "Observed packet loss" : "Mean round-trip time",
    description: loss
      ? "Loss is the percentage of sent probes without a recorded reply. Each applicable method recorded 0.00% loss."
      : "Mean round-trip time of individual ICMP replies. Whiskers show one sample standard deviation.",
    unit,
    digits: loss ? 2 : 3,
    series: [
      {
        key: "value",
        label: loss ? "Loss" : "Mean RTT",
        errorKey: loss ? undefined : "sd",
      },
    ],
    data,
    headers: [
      "Method",
      "Blocks",
      "Replies",
      "Sent",
      "Loss (%)",
      "Mean RTT (ms)",
      "Sample SD (ms)",
    ],
    rows,
  };
}
function httpPanel(chosen: Method[]): Panel {
  const records = study.http.filter((r) => chosen.includes(r.method as Method));
  const data = records.map((r) => ({
    label: names[r.method as Method],
    connect: r.connect,
    ttfb: r.ttfb,
    total: r.total,
  }));
  return {
    title: "Cumulative HTTP timings",
    description:
      "Each mean measures elapsed time from the start of the request. Connect, time to first byte (TTFB), and total share a starting point and should not be added together.",
    unit: "ms",
    digits: 3,
    series: [
      { key: "connect", label: "Connect" },
      { key: "ttfb", label: "TTFB" },
      { key: "total", label: "Total" },
    ],
    data,
    headers: [
      "Method",
      "Connect (ms)",
      "TTFB (ms)",
      "Total (ms)",
      "Bytes",
      "Valid / saved",
    ],
    rows: records.map((r) => [
      names[r.method as Method],
      f(r.connect, 3),
      f(r.ttfb, 3),
      f(r.total, 3),
      r.bytes,
      `${r.valid} / ${r.saved}`,
    ]),
  };
}

export default function Results() {
  const [mode, setMode] = useState<Mode>("tcp");
  const [view, setView] = useState<TcpView>("mean");
  const [direction, setDirection] = useState<Direction | "both">("both");
  const [loss, setLoss] = useState(false);
  const [selected, setSelected] = useState<Method[]>([...methods]);
  const chosen = methods.filter((m) => selected.includes(m));
  const panel =
    mode === "tcp"
      ? tcpPanel(view, chosen, direction)
      : mode === "icmp"
        ? icmpPanel(chosen, loss)
        : httpPanel(chosen);
  return (
    <div className="study-results">
      <div className="workload-switch" role="group" aria-label="Workload">
        {modes.map(({ key, label, Icon }) => (
          <button
            type="button"
            key={key}
            aria-pressed={mode === key}
            onClick={() => setMode(key)}
          >
            <Icon size={17} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <div className="results-panel">
        <div
          className="filter-line"
          role="group"
          aria-label="Connection methods"
        >
          <span>Methods</span>
          {methods.map((m) => (
            <button
              type="button"
              className="method-filter"
              key={m}
              aria-pressed={selected.includes(m)}
              onClick={() =>
                setSelected((prev) =>
                  prev.includes(m) ? prev.filter((k) => k !== m) : [...prev, m],
                )
              }
            >
              <i className={"method-mark " + m} aria-hidden="true" />
              {names[m]}
            </button>
          ))}
        </div>
        <div className="metric-choices">
          {mode === "tcp" && (
            <>
              <label>
                Throughput view
                <select
                  value={view}
                  onChange={(e) => setView(e.target.value as TcpView)}
                >
                  {(Object.keys(tcpViews) as TcpView[]).map((v) => (
                    <option key={v} value={v}>
                      {tcpViews[v][0]}
                    </option>
                  ))}
                </select>
              </label>
              {view !== "asymmetry" && (
                <label>
                  Direction
                  <select
                    value={direction}
                    onChange={(e) =>
                      setDirection(e.target.value as Direction | "both")
                    }
                  >
                    <option value="both">Both directions</option>
                    <option value="forward">Forward</option>
                    <option value="reverse">Reverse</option>
                  </select>
                </label>
              )}
            </>
          )}
          {mode === "icmp" && (
            <label>
              ICMP view
              <select
                value={loss ? "loss" : "rtt"}
                onChange={(e) => setLoss(e.target.value === "loss")}
              >
                <option value="rtt">Round-trip time</option>
                <option value="loss">Packet loss</option>
              </select>
            </label>
          )}
        </div>
        <div className="results-figure">
          <h3>{panel.title}</h3>
          <p>{panel.description}</p>
          {panel.data.length > 0 ? (
            <ComparisonChart {...panel} />
          ) : (
            <p className="plot-empty">
              {chosen.length
                ? "ICMP is inapplicable to SSH local forwarding."
                : "Select a connection method to display results."}
            </p>
          )}
          {mode === "tcp" && (
            <p className="figure-note">
              Forward runs from Mac to Windows. Reverse runs from Windows to
              Mac. The Mac initiates both.
            </p>
          )}
          {mode === "icmp" && (
            <p className="figure-note">
              SSH local forwarding carries selected TCP connections. ICMP RTT
              and loss are inapplicable (N/A).
            </p>
          )}
          {mode === "http" && (
            <p className="figure-note">
              SSH connect measures the handshake with the Mac loopback listener.
              TTFB and total include the forwarded Windows exchange over the
              open tunnel. Tunnel establishment and SSH authentication are
              excluded.
            </p>
          )}
          <a
            className="results-source"
            href={
              sourceRoot +
              "summary.md" +
              {
                tcp: "#tcp-throughput",
                icmp: "#icmp-round-trip-time",
                http: "#http-timing",
              }[mode]
            }
          >
            Published {mode.toUpperCase()} measurements
          </a>
        </div>
        <details className="result-table">
          <summary>
            <span>Numerical table</span>
            <ChevronDown size={17} aria-hidden="true" />
          </summary>
          <div
            className="measure-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Scrollable measurements"
          >
            <table>
              <caption>{panel.title} by selected method</caption>
              <thead>
                <tr>
                  {panel.headers.map((h) => (
                    <th scope="col" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {panel.rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">{r[0]}</th>
                    {r.slice(1).map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <div className="result-exports">
        <span>
          <Download size={16} aria-hidden="true" /> Download complete public
          dataset
        </span>
        <button
          type="button"
          aria-label="Download public results as CSV"
          onClick={() => downloadStudy("csv")}
        >
          CSV
        </button>
        <button
          type="button"
          aria-label="Download public results as JSON"
          onClick={() => downloadStudy("json")}
        >
          JSON
        </button>
      </div>
    </div>
  );
}
