import generated from "./study.generated.json";
import { definitions } from "./schema.ts";
import type { Study } from "./schema.ts";

// The generator verifies revision, structure, units and row coverage before bundling.
export const study = { ...generated, definitions } as Study;

/** Long-form CSV keeps units, applicability and provenance attached to every cell. */
export function serializeStudy(format: "csv" | "json") {
  if (format === "json") return JSON.stringify(study, null, 2) + "\n";
  const rows: string[][] = [
    [
      "dataset",
      "method",
      "direction",
      "metric",
      "value",
      "unit",
      "status",
      "definition",
      "source",
      "revision",
    ],
  ];
  for (const dataset of ["tcp", "icmp", "http", "packets"] as const) {
    for (const row of study[dataset]) {
      for (const [metric, value] of Object.entries(row)) {
        if (["source", "method", "direction", "status"].includes(metric))
          continue;
        const key =
          metric === "mean" || metric === "sd"
            ? dataset + "." + metric
            : metric;
        const def = definitions[key as keyof typeof definitions];
        if (!def) throw new Error("Undefined export metric " + key);
        const status =
          "status" in row
            ? row.status
            : dataset === "packets"
              ? "observed"
              : ["retained", "reduction", "asymmetry"].includes(metric)
                ? "derived"
                : "measured";
        rows.push([
          dataset,
          row.method,
          "direction" in row ? row.direction : "",
          metric,
          value == null ? "" : String(value),
          def[0],
          status,
          def[1],
          row.source,
          study.revision,
        ]);
      }
    }
  }
  return (
    rows
      .map((row) =>
        row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
export function downloadStudy(format: "csv" | "json") {
  const type = format === "csv" ? "text/csv;charset=utf-8" : "application/json";
  const url = URL.createObjectURL(new Blob([serializeStudy(format)], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download =
    "network-comparison-" + study.revision.slice(0, 7) + "." + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
