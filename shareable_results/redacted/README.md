# Redacted benchmark data

These exports contain measurements from the final wired LAN experiment. The original records are retained separately.

| CSV | Contents | Observations |
| --- | --- | ---: |
| [iperf3 throughput](tcp_throughput.csv) | Receiver-reported TCP throughput in decimal Mbps | 160 |
| [ICMP round-trip time](icmp_rtt.csv) | RTT in milliseconds per ping reply | 450 |
| [HTTP timing](http_elapsed_times.csv) | Connect, first-byte, and total times in milliseconds per request | 400 |

The `method` column identifies the connection. `baseline` means untunneled Ethernet. Rows follow collection order within each method. The [observation plots](benchmark_observation_plots.pdf) use that order on the horizontal axis. The exports omit timestamps, network addresses, URLs, block and trial IDs, and other log fields.

## iPerf3 throughput

Each method has 20 forward trials and 20 reverse trials, alternating as collected. Forward is Mac to Windows. Reverse is Windows to Mac. The `receiver_mbps` column is the receiver-reported rate divided by 1,000,000.

## ICMP round-trip time

Ethernet, WireGuard, and Tailscale each have 150 replies from 150 probes. The `rtt_ms` column contains the elapsed time from sending the probe to receiving its reply. SSH local forwarding carries TCP services, so it has no ICMP measurements.

## HTTP timing

Each method has 100 successful requests. All returned HTTP 200 and a 63-byte response.

| Column | Meaning |
| --- | --- |
| `connect_ms` | Elapsed time until the TCP connection completed. |
| `ttfb_ms` | Elapsed time until curl received the first response byte. |
| `total_ms` | Elapsed time until the request completed. |

Each row retains the three cumulative times from one request, converted from seconds to milliseconds at the recorded precision. For SSH, connect time is to the Mac’s local listener on an established forward. First-byte and total times include the forwarded HTTP exchange.

## Summary and packet observations

See the [benchmark summary](../summary.md) for aggregated results and the [packet observations](../packet_comparison.md) for Wireshark findings. Packet captures, screenshots, and private configurations remain separate from these exports.
