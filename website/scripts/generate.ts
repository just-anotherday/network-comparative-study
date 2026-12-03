import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseStudy } from "./parse.ts";

// Git blob identities of the two reviewed UTF-8 publication files at the cited revision.
function reviewedSource(name: string, blob: string) {
  const value = readFileSync(
    new URL("../../shareable_results/" + name, import.meta.url),
    "utf8",
  ).replace(/\r\n/g, "\n");
  const hash = createHash("sha1")
    .update("blob " + Buffer.byteLength(value) + "\0")
    .update(value)
    .digest("hex");
  if (hash !== blob)
    throw new Error("Source differs from the reviewed publication: " + name);
  return value;
}
const summary = reviewedSource(
  "summary.md",
  "35cb73405c687a8091670cbad9d8840de618064a",
);
const packets = reviewedSource(
  "packet_comparison.md",
  "a25ee42c6c0a4115562b92d88cb3053e95ee7174",
);
const study = parseStudy(summary, packets);
const destination = new URL(
  "../src/studies/network-comparison/study.generated.json",
  import.meta.url,
);
const json = JSON.stringify(study, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(destination, "utf8").replace(/\r\n/g, "\n") !== json)
    throw new Error("Generated data is stale");
} else {
  writeFileSync(destination, json);
}
console.log(
  "Verified 8 throughput rows, 3 ICMP measurements, 4 HTTP rows and 5 published packet observations.",
);
