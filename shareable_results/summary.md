# Ethernet benchmark results

These tables cover the final November 11, 2026 wired LAN batches on MacBook and Windows desktop. Baseline throughput is from same-day Ethernet run. Earlier, Wi-Fi pilot, and exploratory runs are excluded.

## TCP throughput

Forward sends bulk data from Mac to Windows and reverse from Windows to Mac. The Mac ran the iperf3 client in both directions. Each trial had 15 measured seconds after a two-second omitted warm-up. Throughput is the receiver rate in decimal Mbps. Mean and range describe the valid saved trials. Sample SD uses the `n − 1` divisor.

| Method | Direction | Valid / saved (20 planned) | Mean Mbps | Sample SD | Range Mbps |
|---|---|---:|---:|---:|---:|
| baseline | forward | 20/20 | 941.43 | 0.13 | 941.05–941.55 |
| baseline | reverse | 20/20 | 940.72 | 1.01 | 937.43–941.45 |
| wireguard | forward | 20/20 | 586.23 | 4.04 | 574.68–596.28 |
| wireguard | reverse | 20/20 | 899.16 | 3.20 | 889.68–901.04 |
| tailscale | forward | 20/20 | 646.35 | 12.71 | 616.46–666.69 |
| tailscale | reverse | 20/20 | 550.97 | 13.14 | 514.73–569.30 |
| ssh | forward | 20/20 | 939.88 | 0.17 | 939.55–940.36 |
| ssh | reverse | 20/20 | 807.65 | 141.82 | 564.19–928.89 |

## ICMP round-trip time

Each applicable method ran three blocks of 50 probes. Mean RTT and sample SD use individual replies in milliseconds. Loss is the percentage of requests without a reply. SSH local forwarding has no ICMP path.

| Method | Blocks | Replies / sent | Loss | Mean RTT (ms) | Sample SD (ms) |
|---|---:|---:|---:|---:|---:|
| baseline | 3 | 150/150 | 0.00% | 1.411 | 0.630 |
| wireguard | 3 | 150/150 | 0.00% | 1.253 | 0.202 |
| tailscale | 3 | 150/150 | 0.00% | 1.316 | 0.123 |

## HTTP timing

| Method | Valid / saved (100 planned) | Bytes | Connect (ms) | TTFB (ms) | Total (ms) | HTTP destination |
|---|---:|---:|---:|---:|---:|---|
| baseline | 100/100 | 63 | 2.928 | 4.420 | 4.740 | `LAN IP:8000/milestone_test.txt` |
| wireguard | 100/100 | 63 | 3.184 | 4.764 | 5.139 | `WireGuard IP:8000/milestone_test.txt` |
| tailscale | 100/100 | 63 | 2.761 | 4.377 | 4.769 | `Tailscale IP:8000/milestone_test.txt` |
| ssh | 100/100 | 63 | 0.367 | 2.629 | 2.889 | `127.0.0.1:8003/milestone_test.txt` |

Each method ran two blocks of 50 requests. All 400 returned HTTP 200 with a 63-byte response. The logs verify response size. Body identity remains unverified because no payload hashes were saved.

Connect, time to first byte (TTFB), and total are means of cumulative times in milliseconds. SSH connect time measures the connection to the Mac loopback listener on TCP 8003. TTFB and total include the exchange forwarded to Windows loopback TCP 8002. SSH setup and authentication are outside these timings.

Subtracting the mean total times before rounding gives differences above Ethernet of **0.398 ms** for WireGuard and **0.028 ms** for Tailscale.
