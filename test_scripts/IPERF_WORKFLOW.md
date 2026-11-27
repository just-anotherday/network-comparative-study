# iPerf3 throughput commands

Start the iPerf3 server using the [Windows setup](SCRIPT_GUIDE.md#windows-setup).

On the Mac, run Bash commands from the repository root and set up the [shared output folder](SCRIPT_GUIDE.md#shared-output-folder). Set `SERVER_IP` to the current Windows address for the active connection, or start the [SSH forward](SCRIPT_GUIDE.md#ssh-local-forwarding).

```bash
SERVER_IP="REPLACE_WITH_CURRENT_WINDOWS_IPV4"

# Set RESULTS_ROOT once using the script guide.
# Choose the command for the active connection.
bash test_scripts/baseline/iperf.sh "$SERVER_IP" "$RESULTS_ROOT/baseline_ethernet_run"
bash test_scripts/wireguard/iperf.sh "$SERVER_IP" "$RESULTS_ROOT/wireguard_ethernet_run"
bash test_scripts/tailscale/iperf.sh "$SERVER_IP" "$RESULTS_ROOT/tailscale_ethernet_run"
bash test_scripts/ssh/iperf.sh "$RESULTS_ROOT/ssh_ethernet_run"
```

Each script alternates **20 forward and 20 reverse trials** and pauses 15 seconds after each. Forward sends data from Mac to Windows. Reverse sends it from Windows to Mac. A batch takes about 22 minutes.

The automation runs the equivalent of these commands. For SSH, use `127.0.0.1` and port `5202`.

```bash
iperf3 -4 -c "$SERVER_IP" -p 5201 -t 15 -O 2 -P 1 -J
iperf3 -4 -c "$SERVER_IP" -p 5201 -t 15 -O 2 -P 1 -R -J
```

- `-t 15 -O 2` measures 15 seconds after a 2-second warm-up.
- `-P 1` uses one TCP stream. `-R` reverses the bulk data direction.
- `-J` outputs JSON. The scripts store it under `forward/stdout/` and `reverse/stdout/`. The adjacent `stderr/` and `metadata/` folders contain error output, start times, and exit codes.

Use `end.sum_received.bits_per_second` divided by 1,000,000 for receiver throughput in Mbps.

Pass the same method folder to the applicable ping and HTTP scripts. See the [shared output folder guide](SCRIPT_GUIDE.md#shared-output-folder).
