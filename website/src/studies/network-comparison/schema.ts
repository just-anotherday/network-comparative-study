export const methods = ["baseline", "wireguard", "tailscale", "ssh"] as const;
export type Method = (typeof methods)[number];
export type Direction = "forward" | "reverse";
export const revision = "cf7cf6bbd1bbf9b98f55740d47810398ecb21353";
export const sourceRoot =
  "https://github.com/just-anotherday/network-comparative-study/blob/" +
  revision +
  "/shareable_results/";

export interface Throughput {
  method: Method;
  direction: Direction;
  valid: number;
  saved: number;
  mean: number;
  sd: number;
  min: number;
  max: number;
  retained: number;
  reduction: number;
  asymmetry: number;
  source: string;
}
export interface Ping {
  method: Method;
  status: "measured" | "notApplicable" | "missing";
  blocks: number | null;
  replies: number | null;
  sent: number | null;
  mean: number | null;
  sd: number | null;
  loss: number | null;
  source: string;
}
export interface Http {
  method: Method;
  valid: number;
  saved: number;
  bytes: number;
  connect: number;
  ttfb: number;
  total: number;
  source: string;
}
export interface Packet {
  method: Method;
  frame: number;
  protocol: string;
  port: string;
  observation: string;
  evidence: string;
  source: string;
}
export interface Study {
  revision: string;
  definitions: typeof definitions;
  tcp: Throughput[];
  icmp: Ping[];
  http: Http[];
  packets: Packet[];
}
export const definitions = {
  valid: ["count", "Valid saved trials or requests."],
  saved: ["count", "Saved trials or requests."],
  "tcp.mean": [
    "Mbps",
    "Arithmetic mean receiver throughput, in decimal megabits per second.",
  ],
  "tcp.sd": [
    "Mbps",
    "Sample standard deviation of receiver throughput, divisor n − 1.",
  ],
  min: ["Mbps", "Lowest observed valid receiver throughput."],
  max: ["Mbps", "Highest observed valid receiver throughput."],
  retained: [
    "%",
    "100 × published method mean / published same-direction Ethernet mean.",
  ],
  reduction: [
    "%",
    "100 × (Ethernet mean − method mean) / same-direction Ethernet mean. Uses published rounded means.",
  ],
  asymmetry: [
    "%",
    "100 × (reverse mean − forward mean) / forward mean for this method, using published rounded means.",
  ],
  "icmp.mean": [
    "ms",
    "Arithmetic mean ICMP round-trip time over individual replies.",
  ],
  "icmp.sd": [
    "ms",
    "Sample standard deviation of individual ICMP reply times, divisor n − 1.",
  ],
  blocks: ["count", "Probe blocks for this method."],
  replies: ["count", "Probes with a recorded reply."],
  sent: ["count", "Probes sent."],
  loss: ["%", "Percentage of sent probes with no recorded reply."],
  bytes: ["bytes", "Recorded HTTP response size."],
  connect: [
    "ms",
    "Mean cumulative time to TCP connection. SSH connects to the local listener of an established forward.",
  ],
  ttfb: [
    "ms",
    "Mean cumulative time to first response byte. SSH includes the forwarded exchange and excludes login and tunnel setup.",
  ],
  total: [
    "ms",
    "Mean cumulative time to completion. SSH includes the forwarded exchange and excludes login and tunnel setup.",
  ],
  frame: ["frame number", "Identifier within the cited capture or screenshot."],
  protocol: ["protocol name", "Visible protocol in the selected frame."],
  port: [
    "transport and port",
    "Service or outer tunnel port observed in this frame.",
  ],
  observation: [
    "text",
    "Published description of this frame on the physical Ethernet link.",
  ],
  evidence: [
    "source type",
    "Combined capture or reviewed screenshot as documented in the publication.",
  ],
} as const;
