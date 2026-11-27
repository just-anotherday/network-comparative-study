# Time 100 HTTP requests over WireGuard and save the timings and errors.

(
  # Supply the Windows server’s current WireGuard tunnel IPv4 address.
  USAGE="Usage: bash test_scripts/wireguard/http_timing.sh SERVER_IP RUN_DIR"
  SERVER_IP="${1:?$USAGE}"

  URL="http://${SERVER_IP}:8000/milestone_test.txt"
  RUN_DIR="${2:?$USAGE}"
  OUT="$RUN_DIR/http/$(date +%Y%m%d_%H%M%S)"
  mkdir -p "$(dirname "$OUT")" && mkdir "$OUT" || exit 1
  printf '%s\n' "$URL" > "$OUT/url.txt" || exit 1

  printf 'block,trial,connect_s,ttfb_s,total_s,http_code,bytes_downloaded,curl_exitcode\n' \
    > "$OUT/timings.csv"

  for block in 01 02; do
    echo "Running Wireguard HTTP block $block of 02"

    for trial in {01..50}; do
      timing=$(curl --noproxy '*' --http1.1 --silent --show-error \
        --max-time 10 --output /dev/null \
        --write-out '%{time_connect},%{time_starttransfer},%{time_total},%{http_code},%{size_download}' \
        "${URL}?block=${block}&trial=${trial}" 2>> "$OUT/curl.err")
      code=$?
      printf '%s,%s,%s,%s\n' "$block" "$trial" "${timing:-,,,000,0}" "$code" \
        >> "$OUT/timings.csv"
      sleep 0.2
    done

    if [[ "$block" == 01 ]]; then sleep 15; fi
  done

  echo "Wireguard HTTP timings saved to: $OUT"
)
