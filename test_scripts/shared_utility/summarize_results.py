"""Print a Markdown summary of the saved Ethernet benchmark results."""

import argparse
import csv
import json
import math
import re
import statistics
from pathlib import Path

METHODS = ("baseline", "wireguard", "tailscale", "ssh")


def one_match(paths, label):
    matches = sorted(paths)
    if len(matches) != 1:
        raise ValueError(f"Expected one {label}, found {len(matches)}")
    return matches[0]


def throughput(folder, direction):
    root = folder / direction
    files = sorted((root / "stdout").glob("*.json"))
    values = []
    for path in files:
        if (root / "metadata" / f"{path.stem}.exitcode.txt").read_text().strip() != "0":
            continue
        try:
            trial = json.loads(path.read_text())
            settings = trial["start"]["test_start"]
            if trial.get("error") or (
                settings["protocol"], settings["num_streams"], settings["duration"],
                settings["omit"], settings["reverse"]
            ) != ("TCP", 1, 15, 2, int(direction == "reverse")):
                continue
            rate = trial["end"]["sum_received"]["bits_per_second"] / 1_000_000
            if math.isfinite(rate) and rate > 0:
                values.append(rate)
        except (ValueError, KeyError, TypeError):
            continue
    return values, len(files)


def ping(folder):
    batch = one_match((folder / "ping").glob("*/stdout"), f"ping batch in {folder}")
    sent = received = 0
    replies = []
    blocks = sorted(batch.glob("*.txt"))
    for block in blocks:
        output = block.read_text()
        match = re.search(r"(\d+) packets transmitted, (\d+) packets received", output)
        if not match:
            raise ValueError(f"Missing ping packet counts in {block}")
        transmitted, returned = map(int, match.groups())
        samples = [float(value) for value in re.findall(r"time=([\d.]+) ms", output)]
        if len(samples) != returned or returned > transmitted:
            raise ValueError(f"Reply count mismatch in {block}")
        sent += transmitted
        received += returned
        replies.extend(samples)
    if not sent:
        raise ValueError(f"No ping requests in {batch}")
    return len(blocks), sent, received, replies


def http(folder, expected_bytes):
    path = one_match((folder / "http").glob("*/timings.csv"), f"HTTP batch in {folder}")
    with path.open(newline="") as stream:
        rows = list(csv.DictReader(stream))
    valid = []
    sizes = set()
    request_ids = set()
    for row in rows:
        request_id = (int(row["block"]), int(row["trial"]))
        if request_id in request_ids:
            raise ValueError(f"Duplicate HTTP block and trial in {path}")
        request_ids.add(request_id)
        if row["http_code"] != "200" or row["curl_exitcode"] != "0":
            continue
        connect, first_byte, total = (
            float(row[key]) for key in ("connect_s", "ttfb_s", "total_s")
        )
        size = int(row["bytes_downloaded"])
        if expected_bytes is not None and size != expected_bytes:
            continue
        if size > 0 and 0 <= connect <= first_byte <= total and math.isfinite(total):
            valid.append((connect * 1000, first_byte * 1000, total * 1000))
            sizes.add(size)
    url_file = path.with_name("url.txt")
    url = url_file.read_text().strip() if url_file.is_file() else ""
    target = "URL absent from log"
    if url:
        if path.with_name("target_source.txt").is_file():
            target = "URL documented after collection (redacted)"
        elif url == "http://127.0.0.1:8003/milestone_test.txt":
            target = f"`{url}`"
        else:
            target = "Recorded (redacted)"
    return valid, len(rows), sizes, target


def mean(values, places):
    return f"{statistics.mean(values):.{places}f}" if values else "—"


def sample_sd(values, places):
    return f"{statistics.stdev(values):.{places}f}" if len(values) > 1 else "—"


def report(root, expected_bytes=None):
    folders = {method: one_match(root.glob(f"{method}_ethernet_*"), f"{method} run folder")
               for method in METHODS}
    lines = [
        "# Ethernet benchmark results", "",
        "## TCP throughput", "",
        "| Method | Direction | Valid / saved (20 planned) | Mean Mbps | Sample SD | Range Mbps |",
        "|---|---|---:|---:|---:|---:|",
    ]
    for method, folder in folders.items():
        for direction in ("forward", "reverse"):
            rates, saved = throughput(folder, direction)
            spread = f"{min(rates):.2f}–{max(rates):.2f}" if rates else "—"
            lines.append(f"| {method} | {direction} | {len(rates)}/{saved} | "
                         f"{mean(rates, 2)} | {sample_sd(rates, 2)} | {spread} |")

    lines += ["", "## ICMP round-trip time", "",
              "| Method | Blocks | Replies / sent | Loss | Mean RTT (ms) | Sample SD (ms) |",
              "|---|---:|---:|---:|---:|---:|"]
    for method in METHODS[:-1]:
        blocks, sent, received, replies = ping(folders[method])
        lines.append(f"| {method} | {blocks} | {received}/{sent} | "
                     f"{100 * (sent - received) / sent:.2f}% | {mean(replies, 3)} | "
                     f"{sample_sd(replies, 3)} |")

    lines += ["", "## HTTP timing", "",
              "| Method | Valid / saved (100 planned) | Bytes | Connect (ms) | TTFB (ms) | Total (ms) | Target |",
              "|---|---:|---:|---:|---:|---:|---|"]
    for method, folder in folders.items():
        valid, saved, sizes, target = http(folder, expected_bytes)
        times = [mean(list(column), 3) for column in zip(*valid)] if valid else ["—"] * 3
        payload = ", ".join(str(size) for size in sorted(sizes)) or "—"
        lines.append(f"| {method} | {len(valid)}/{saved} | {payload} | "
                     f"{' | '.join(times)} | {target} |")
    lines += ["", "HTTP values are means. SSH connect time is to the local forward.",
              "Matching response sizes do not establish identical response bodies.",
              "Check the original command before attributing an HTTP batch whose URL is absent."]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    default_root = Path(__file__).resolve().parents[2] / "results"
    parser.add_argument("--results", type=Path, default=default_root)
    parser.add_argument("--expected-bytes", type=int, help="require this HTTP response size")
    args = parser.parse_args()
    if args.expected_bytes is not None and args.expected_bytes < 1:
        parser.error("--expected-bytes must be positive")
    try:
        print(report(args.results, args.expected_bytes))
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"Cannot summarize results: {error}\n")


if __name__ == "__main__":
    main()
