#!/bin/sh
# usage (from the repo root, after src/pool.js): sh src/run-analysis.sh <name> <labels file> [analyze args...]
N=$1; L=$2; shift 2
S=data/study
node --max-old-space-size=15000 src/analyze.js $S/links.json $S/scores.tsv $S/$L "$@" --boot 10000 > results/$N.json 2> data/an-$N.log && echo "ok $N" || echo "FAILED $N"
