# Open local SSH forwards for the Windows iPerf3 and HTTP servers.

# Supply the Windows server’s current wired LAN IPv4 address.
SERVER_IP="${1:?Usage: bash test_scripts/ssh/start_forward.sh SERVER_IP SSH_USER}"
SSH_USER="${2:?Supply your Windows SSH username.}"

ssh -N -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:5202:127.0.0.1:5201 \
  -L 127.0.0.1:8003:127.0.0.1:8002 \
  "$SSH_USER@$SERVER_IP"
