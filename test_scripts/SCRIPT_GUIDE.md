# Script guide

Follow this workflow to collect and summarize measurements with a macOS client and a Windows server. See the [iPerf3 workflow](IPERF_WORKFLOW.md) for throughput flags and units.

## Prerequisites

- Use two hosts on the same wired LAN. Install iPerf3 on both. On the Mac, use Bash, curl, ping, and the SSH client. The summary helper uses Python 3 and its standard library.
- On Windows, use Python 3 with the `py` launcher for the HTTP service. For SSH, run OpenSSH Server with local forwarding enabled. Ensure the test ports are reachable on the trusted lab network.
- Configure both WireGuard peers or enroll both hosts in the same Tailscale tailnet before testing those methods. Wireshark needs capture access to the Mac's physical Ethernet interface.

## Shared output folder

Run all Bash commands from the repository root on the Mac, including those in the separate SSH terminal. Run the Windows PowerShell commands in the terminals described below.

Set the session path once in the collection terminal and reuse it for all four methods.

```bash
RESULTS_ROOT="$PWD/results/session_$(date +%Y%m%d_%H%M%S)"
```

| Method | Collection script arguments | Method folder example |
| --- | --- | --- |
| baseline, wireguard, tailscale | `SERVER_IP RUN_DIR` | `$RESULTS_ROOT/baseline_ethernet_run` |
| ssh | `RUN_DIR` | `$RESULTS_ROOT/ssh_ethernet_run` |

Collection scripts require the run folder shown above. Pass the same method folder to all its collection scripts.

## Windows setup

Use `ipconfig` to find the wired IPv4 address. Place a 63-byte plain-text file named `milestone_test.txt` in a dedicated serving directory. Use the same file for every method and check its text and byte count with the probes below.

Run iPerf3 in its own PowerShell terminal.

```powershell
iperf3 -s -p 5201
```

From the serving directory, run the HTTP server for Ethernet, WireGuard, and Tailscale in a second terminal.

```powershell
py -m http.server 8000
```

For the SSH workload, confirm `sshd` is running. Serve the same file on Windows loopback in another terminal, leaving iPerf3 running.

```powershell
Get-Service sshd
py -m http.server 8002 --bind 127.0.0.1
```

If you change a port, update the corresponding server, client or forwarding destination, probe URLs, and capture filters together.

## Ethernet baseline, WireGuard, and Tailscale

Use only the connection method under test. Disconnect both tunnels for baseline. For WireGuard or Tailscale, enable only that tunnel and substitute the Windows address on that path. Verify the route and check a recent WireGuard handshake or a direct Tailscale peer path. Record the Tailscale path before and after the batch. If the destination changes during collection, record the interruption and start a fresh batch.

```bash
METHOD=baseline  # or wireguard or tailscale
SERVER_IP="REPLACE_WITH_CURRENT_WINDOWS_IPV4"
route -n get "$SERVER_IP"
bash test_scripts/shared_utility/http_request.sh "$SERVER_IP"
```

Check the expected text, HTTP 200, and byte count before running the batches. Use the same method folder for all three.

```bash
RUN_DIR="$RESULTS_ROOT/${METHOD}_ethernet_run"
bash "test_scripts/$METHOD/iperf.sh" "$SERVER_IP" "$RUN_DIR"
bash "test_scripts/$METHOD/ping.sh" "$SERVER_IP" "$RUN_DIR"
bash "test_scripts/$METHOD/http_timing.sh" "$SERVER_IP" "$RUN_DIR"
```

## SSH local forwarding

Disconnect both VPNs. Open the SSH forwards in a separate Mac terminal. Verify the Windows SSH host key and leave the terminal open.

```bash
LAN_IP="REPLACE_WITH_CURRENT_WINDOWS_WIRED_IPV4"
SSH_USER="REPLACE_WITH_WINDOWS_USERNAME"
bash test_scripts/ssh/start_forward.sh "$LAN_IP" "$SSH_USER"
```

The script maps Mac loopback TCP 5202 to Windows loopback TCP 5201, and Mac loopback TCP 8003 to Windows loopback TCP 8002. In the collection terminal where `RESULTS_ROOT` is set, check the forwarded file.

```bash
curl --noproxy '*' --fail --show-error --max-time 10 \
  --write-out '\nHTTP %{http_code}, %{size_download} bytes\n' \
  'http://127.0.0.1:8003/milestone_test.txt'
```

Once the file check succeeds, collect both batches in the same SSH run folder.

```bash
RUN_DIR="$RESULTS_ROOT/ssh_ethernet_run"
bash test_scripts/ssh/iperf.sh "$RUN_DIR"
bash test_scripts/ssh/http_timing.sh "$RUN_DIR"
```

SSH local forwarding carries selected TCP services, so ICMP is inapplicable. Curl connect time measures the Mac's connection to its local listener. TTFB and total include the forwarded HTTP exchange over the established session. SSH setup and authentication are outside those timings.

## Wireshark

Identify the physical Ethernet interface on the Mac with `networksetup -listallhardwareports`. Start a short capture, repeat the single HTTP probe for the active connection, and stop the capture. Use the Windows address relevant to the method for the request, or Mac loopback TCP 8003 for SSH. The filters below use a placeholder for the Windows wired IP visible on Ethernet. Use the ports observed in your capture.

| Connection | Display filter example |
| --- | --- |
| Ethernet | `ip.addr == 192.0.2.10 && tcp.port == 8000` |
| WireGuard | `ip.addr == 192.0.2.10 && udp.port == 42050` |
| Tailscale | `ip.addr == 192.0.2.10 && udp.port == 41641` |
| SSH | `ip.addr == 192.0.2.10 && tcp.port == 22` |

## Summarize new results

After collecting all four methods, run the summary helper on the session. Pass the expected byte count for a comparable 63-byte workload.

```bash
bash test_scripts/shared_utility/summarize_results.sh --results "$RESULTS_ROOT" --expected-bytes 63
```

Each session needs one `<method>_ethernet_<label>` folder per method, with one HTTP batch and, for each IP path, one ping batch. The ping parser expects macOS English-format output.

## Script outputs

Each method folder contains `forward/`, `reverse/`, and `http/`. IP paths also create `ping/`. Ping and HTTP create timestamped subfolders.

| Script | Automation and output |
|---|---|
| `baseline/iperf.sh`, `wireguard/iperf.sh`, `tailscale/iperf.sh`, `ssh/iperf.sh` | Runs 20 alternating forward and reverse pairs with one TCP stream, a 2-second warm-up, 15 measured seconds, and a 15-second pause after each trial. Saves JSON, stderr, start times, and exit codes under `forward/` and `reverse/`. |
| `baseline/ping.sh`, `wireguard/ping.sh`, `tailscale/ping.sh` | Sends three blocks of 50 ICMP requests with 15-second pauses. Saves replies and packet-loss summaries, stderr, start times, and exit codes. |
| `shared_utility/http_request.sh` | Prints the file contents, HTTP status, and byte count for a single request. |
| `http_timing.sh` in each connection folder | Sends two blocks of 50 requests. Saves connection, first-byte, and total times in `timings.csv`, the target in `url.txt`, and errors in `curl.err`. |
| `ssh/start_forward.sh` | Opens the local SSH forwards for iPerf3 and HTTP. Leave it running during SSH tests. |
| `shared_utility/summarize_results.sh` | Calls `summarize_results.py` to read saved runs and print Markdown tables to standard output for throughput, ping, and HTTP timing. |
