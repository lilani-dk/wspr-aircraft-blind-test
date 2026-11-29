#!/bin/sh
# One study day end to end (PROTOCOL.md): download ADS-B and WSPR, extract widebody tracks, score blind, label (real and the
# +3 h null). Usage: sh src/run-day.sh YYYY-MM-DD   (from the repo root). Leaves data/<day>/ with scores, links, labels.
set -eu
DAY=$1
D=data/$DAY
mkdir -p "$D"
TAG="v$(echo "$DAY" | tr - .)-planes-readsb-prod-0"
YEAR=$(echo "$DAY" | cut -c1-4)
if [ ! -s "$D/widebody.json" ]; then
  curl -fsS -m 60 "https://api.github.com/repos/adsblol/globe_history_$YEAR/releases/tags/$TAG" | grep -o '"browser_download_url": "[^"]*"' | cut -d'"' -f4 > "$D/urls.txt"
  [ -s "$D/urls.txt" ] || { echo "no ADS-B release $TAG" >&2; exit 1; }
  for u in $(cat "$D/urls.txt"); do curl -fsSL -o "$D/$(basename "$u")" "$u"; done
  mkdir -p "$D/x"
  cat "$D"/*.tar.* | tar -x -C "$D/x" ./traces
  node src/aircraft.js "$D/x/traces" "$D/widebody.json"
  rm -rf "$D/x" "$D"/*.tar.*
fi
NEXT=$(node -e "console.log(new Date(Date.parse('$DAY')+86400000).toISOString().slice(0,10))")
if [ ! -s "$D/wspr.tsv.gz" ]; then
  curl -fsS -m 900 -H "Accept-Encoding: gzip" -o "$D/wspr.tsv.gz" "https://db1.wspr.live/?enable_http_compression=1&query=SELECT%20toUnixTimestamp(time)%20t,band,tx_sign,tx_lat,tx_lon,rx_sign,rx_lat,rx_lon,distance,snr,drift%20FROM%20wspr.rx%20WHERE%20time%20%3E%3D%20'$DAY%2000:00:00'%20AND%20time%20%3C%20'$NEXT%2000:00:00'%20FORMAT%20TSV"
fi
node --max-old-space-size=8192 src/score.js "$D/wspr.tsv.gz" "$D/day"
node --max-old-space-size=12288 src/label.js "$D/day.links.json" "$D/widebody.json" 0 "$D/day.labels.tsv" "$D/day.scores.tsv"
node --max-old-space-size=12288 src/label.js "$D/day.links.json" "$D/widebody.json" 10800 "$D/day.labels-null.tsv" "$D/day.scores.tsv"
echo "done $DAY"
