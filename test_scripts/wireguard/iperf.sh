# Run alternating WireGuard throughput trials and save JSON, errors, and trial metadata.

# Supply the Windows server’s current WireGuard tunnel IPv4 address.
USAGE="Usage: bash test_scripts/wireguard/iperf.sh SERVER_IP RUN_DIR"
SERVER_IP="${1:?$USAGE}"
OUT="${2:?$USAGE}"

if [[ -e "$OUT/forward" || -e "$OUT/reverse" ]]; then
  echo "Existing throughput output found. Choose a fresh run folder." >&2
  exit 1
fi

mkdir -p "$OUT" && mkdir "$OUT/forward" "$OUT/reverse" || exit 1
for DIRECTION in forward reverse; do
  mkdir "$OUT/$DIRECTION"/{stdout,stderr,metadata} || exit 1
done

for i in {01..20}; do
  for DIRECTION in forward reverse; do
    echo "Running $DIRECTION trial $i of 20"

    if [[ "$DIRECTION" == reverse ]]; then
      EXTRA=(-R)
    else
      EXTRA=()
    fi

    date -u '+%Y-%m-%dT%H:%M:%SZ' \
      > "$OUT/$DIRECTION/metadata/$i.started.txt"

    iperf3 -4 -c "$SERVER_IP" -p 5201 \
      -t 15 -O 2 -P 1 "${EXTRA[@]}" -J \
      > "$OUT/$DIRECTION/stdout/$i.json" \
      2> "$OUT/$DIRECTION/stderr/$i.err"

    echo "$?" > "$OUT/$DIRECTION/metadata/$i.exitcode.txt"
    sleep 15
  done
done

echo "Results saved to: $OUT"
