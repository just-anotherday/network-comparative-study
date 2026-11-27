# Print Markdown tables from saved throughput, ping, and HTTP results.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)" || exit 1
exec python3 "$SCRIPT_DIR/summarize_results.py" "$@"
