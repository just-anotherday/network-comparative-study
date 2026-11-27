# WireGuard, Tailscale, and SSH Performance Comparison

This study compares WireGuard, Tailscale, and SSH local port forwarding with untunneled Ethernet on a wired LAN. A macOS client and Windows server were used to measure TCP throughput, ICMP round-trip time where applicable, HTTP timing, and packet visibility. The results describe this test setup.

## Results and scripts

- [Benchmark results](shareable_results/summary.md)
- [Packet visibility observations](shareable_results/packet_comparison.md)
- [Complete setup and execution guide](test_scripts/SCRIPT_GUIDE.md)
- [iPerf3 workflow](test_scripts/IPERF_WORKFLOW.md)

## Data availability

This repository contains redacted experimental results and test scripts. Original measurement logs, packet captures, screenshots, and private configurations are retained locally and are available upon request, subject to privacy redactions. Recomputing the published tables requires the original logs.
