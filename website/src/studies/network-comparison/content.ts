export const revision = "cf7cf6bbd1bbf9b98f55740d47810398ecb21353";
export const repository =
  "https://github.com/just-anotherday/network-comparative-study";
export const source = (path: string) =>
  repository + "/blob/" + revision + "/" + path;
export const title =
  "Comparing WireGuard VPN, SSH Tunneling and Tailscale for Secure Network Communication";
export const sections = [
  ["abstract", "Abstract"],
  ["background", "Technical background"],
  ["objectives", "Research objectives"],
  ["environment", "Experimental environment"],
  ["architecture", "Network architecture"],
  ["methodology", "Methodology"],
  ["results", "Performance results"],
  ["visibility", "Packet visibility"],
  ["discussion", "Discussion"],
  ["limitations", "Limitations"],
  ["reproducibility", "Reproducibility"],
  ["conclusion", "Conclusion and future research"],
  ["references", "References"],
] as const;
export const references = [
  [
    "Published benchmark results",
    "Throughput, round-trip time and cumulative HTTP timing.",
    source("shareable_results/summary.md"),
  ],
  [
    "Packet visibility observations",
    "Redacted observations from the physical Ethernet capture point.",
    source("shareable_results/packet_comparison.md"),
  ],
  [
    "Benchmark script guide",
    "Environment setup, workload execution and collection scripts.",
    source("test_scripts/SCRIPT_GUIDE.md"),
  ],
  [
    "iPerf3 measurement workflow",
    "Receiver rate, direction, stream count and warm-up interval.",
    source("test_scripts/IPERF_WORKFLOW.md"),
  ],
  [
    "Redacted benchmark observations",
    "Public exports and field definitions for independent numerical checks.",
    source("shareable_results/redacted/README.md"),
  ],
];
