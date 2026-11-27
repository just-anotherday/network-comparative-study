# Measure RTT and packet loss over Ethernet baseline in three blocks of 50 requests.

(
  # Supply the Windows server’s current wired LAN IPv4 address.
  USAGE="Usage: bash test_scripts/baseline/ping.sh SERVER_IP RUN_DIR"
  SERVER_IP="${1:?$USAGE}"

  RUN_DIR="${2:?$USAGE}"
  OUT="$RUN_DIR/ping/$(date +%Y%m%d_%H%M%S)"
  mkdir -p "$(dirname "$OUT")" && mkdir "$OUT" || exit 1
  mkdir "$OUT/stdout" "$OUT/stderr" "$OUT/metadata" || exit 1

  for i in 01 02 03; do
    echo "Running ping block $i of 03"
    date -u '+%Y-%m-%dT%H:%M:%SZ' > "$OUT/metadata/${i}.started.txt"
    ping -n -c 50 "$SERVER_IP" > "$OUT/stdout/${i}.txt" 2> "$OUT/stderr/${i}.err"
    echo "$?" > "$OUT/metadata/${i}.exitcode.txt"
    sleep 15
  done

  echo "Ping results saved to: $OUT"
)
