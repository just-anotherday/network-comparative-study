# Ethernet packet visibility

Packet inspection used separate HTTP probes from the timing runs and requested the same 63-byte test file, `milestone_test.txt`. Ethernet, WireGuard, and Tailscale probed the Windows address for the active method on TCP 8000. SSH probed the Mac listener at `127.0.0.1:8003`, forwarded to Windows loopback TCP 8002.

The Ethernet, WireGuard, and Tailscale frames come from the combined capture on the physical Ethernet link. SSH frame 84 comes from a separate Wireshark screenshot. No raw SSH capture was available. Frame numbers refer to their respective sources.

| Connection | Frame | Visible protocol | Service or tunnel port | Observation |
|---|---:|---|---|---|
| Ethernet baseline | 90 | HTTP | TCP 8000 | Wireshark decoded the GET request. |
| Ethernet baseline | 93 | HTTP | TCP 8000 | Wireshark decoded the 200 OK response and its readable 63-byte text body. |
| WireGuard | 854 | WireGuard | UDP 42050 | Wireshark identified encrypted transport data. The selected packet did not expose readable HTTP. |
| Tailscale | 1218 | WireGuard | UDP 41641 | Wireshark identified encrypted transport data. The selected packet did not expose readable HTTP. |
| SSH local forwarding | 84 | SSH | TCP 22 | The screenshot shows a server packet labeled encrypted by Wireshark. |

These observations apply to the selected frames at the Ethernet capture point.
