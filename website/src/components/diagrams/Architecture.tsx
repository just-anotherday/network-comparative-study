import { useId, useState, type KeyboardEvent } from "react";
import { Cable, Eye, Laptop, Monitor } from "lucide-react";
import { study } from "../../studies/network-comparison/data";
import "./architecture.css";

const paths = [
  {
    key: "baseline",
    label: "Ethernet",
    title: "Direct service connection",
    client: "HTTP client opens a TCP connection to the Windows service.",
    wire: "Ethernet carries the application’s TCP/IP packets directly.",
    server: "HTTP server accepts the client TCP connection.",
    layers: ["Ethernet", "IP", "TCP", "HTTP"],
  },
  {
    key: "wireguard",
    label: "WireGuard",
    title: "Encrypted IP tunnel",
    client:
      "The client routes the service connection through its WireGuard interface.",
    wire: "WireGuard carries the encrypted inner IP packet over UDP.",
    server:
      "The peer decrypts the inner packet and delivers it to the HTTP service.",
    layers: [
      "Ethernet",
      "Outer IP",
      "UDP",
      "WireGuard",
      "Encrypted inner IP / TCP / HTTP",
    ],
  },
  {
    key: "tailscale",
    label: "Tailscale",
    title: "WireGuard-based peer connection",
    client:
      "The HTTP client connects to the service through the Tailscale interface.",
    wire: "The observed LAN path carries WireGuard transport data over UDP.",
    server:
      "The Tailscale peer decrypts the packet for the Windows HTTP service.",
    layers: [
      "Ethernet",
      "Outer IP",
      "UDP",
      "WireGuard",
      "Encrypted inner IP / TCP / HTTP",
    ],
  },
  {
    key: "ssh",
    label: "SSH forwarding",
    title: "Application stream forwarding",
    client:
      "The HTTP client connects to an existing TCP listener on Mac loopback.",
    wire: "A channel in the authenticated SSH session carries the application bytes over TCP.",
    server:
      "The SSH server opens a separate TCP connection to the loopback HTTP service.",
    layers: ["Ethernet", "IP", "TCP", "SSH", "Encrypted channel data"],
  },
] as const;

export function Architecture() {
  const [index, setIndex] = useState(0);
  const id = useId();
  const path = paths[index];
  function navigate(event: KeyboardEvent<HTMLButtonElement>, position: number) {
    const targets: Record<string, number> = {
      ArrowLeft: (position + paths.length - 1) % paths.length,
      ArrowRight: (position + 1) % paths.length,
      Home: 0,
      End: paths.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setIndex(target);
    document.getElementById(`${id}-tab-${target}`)?.focus();
  }
  return (
    <div className="architecture-explorer">
      <div
        className="architecture-tabs"
        role="tablist"
        aria-label="Connection architecture"
      >
        {paths.map((item, i) => (
          <button
            type="button"
            key={item.key}
            id={`${id}-tab-${i}`}
            role="tab"
            aria-controls={`${id}-panel-${i}`}
            aria-selected={index === i}
            tabIndex={index === i ? 0 : -1}
            onClick={() => setIndex(i)}
            onKeyDown={(event) => navigate(event, i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {paths.map((item, i) => (
        <div
          key={item.key}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={index !== i}
          tabIndex={0}
        >
          {index === i && (
            <figure className="architecture-figure">
              <figcaption>
                <span>Conceptual protocol diagram</span>
                <strong>{path.title}</strong>
              </figcaption>
              <ol className="architecture-path">
                <li>
                  <i>
                    <Laptop aria-hidden="true" />
                  </i>
                  <strong>Mac client</strong>
                  <p>{path.client}</p>
                </li>
                <li>
                  <i>
                    <Cable aria-hidden="true" />
                  </i>
                  <strong>Physical Ethernet</strong>
                  <p>{path.wire}</p>
                  <span className="architecture-probe">
                    <Eye aria-hidden="true" size={16} /> Capture point
                  </span>
                </li>
                <li>
                  <i>
                    <Monitor aria-hidden="true" />
                  </i>
                  <strong>Windows server</strong>
                  <p>{path.server}</p>
                </li>
              </ol>
              <div className="architecture-envelope">
                <strong>Protocol layers, outer to inner</strong>
                <ol>
                  {path.layers.map((layer) => (
                    <li key={layer}>{layer}</li>
                  ))}
                </ol>
              </div>
            </figure>
          )}
        </div>
      ))}
    </div>
  );
}

export function PacketEvidence() {
  return (
    <div className="packet-evidence">
      <p>
        Separate HTTP probes supplied the visibility evidence. Ethernet,
        WireGuard, and Tailscale share one capture on the physical Ethernet
        link. The SSH frame comes from a reviewed screenshot. Frame numbers are
        local to each source.
      </p>
      <div
        className="packet-scroll"
        role="region"
        aria-label="Selected frames comparison"
        tabIndex={0}
      >
        <table>
          <caption>Selected packet observations</caption>
          <thead>
            <tr>
              {[
                "Method",
                "Frame and source",
                "Visible protocol",
                "Observation",
              ].map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {study.packets.map((row) => (
              <tr key={`${row.method}-${row.frame}`}>
                <th scope="row">
                  {paths.find((path) => path.key === row.method)?.label}
                </th>
                <td>
                  <a
                    href={row.source}
                    aria-label={`Published source for ${row.method} frame ${row.frame}`}
                  >
                    {row.frame}
                  </a>
                  <small>{row.evidence}</small>
                </td>
                <td>
                  {row.protocol}
                  <small>{row.port}</small>
                </td>
                <td>{row.observation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        The selected frames document what a physical-link observer could read
        during these probes. Packet sizes, timing, and outer transport metadata
        can remain visible under encryption. The observations alone cannot
        establish session-wide confidentiality or overall security.
      </p>
    </div>
  );
}
