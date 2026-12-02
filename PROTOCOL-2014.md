# Follow-up test: the 2014 stations and paths

Version 1.0, written 2 December 2026, before any data for the days below was downloaded or looked at. The SHA-256 of this
file and of the new code is recorded in `PROTOCOL-2014.sha256`; this commit is the public timestamp.

## Why

The main test (`PROTOCOL.md`, `RESULTS.md`: not supported, AUC 0.5011) used every WSPR link in October-November 2026. The
obvious objection is that the 2026 network is not the 2014 network that the MH370 analysis used. This follow-up asks the
same question on the stations and paths that were actually on the air on the MH370 nights.

Station density by itself does not change what happens on one path when an aircraft crosses it; what can differ is which
stations, where, on which paths and bands. So the subsets below keep those.

## What is the same

Everything in `PROTOCOL.md` v1.3: the data sources, the definitions (link, slot, crossing at D = 5 km, clean slot, control
slots), the blind scores S1 and S2, the stratified AUC, the cluster bootstrap over links (10,000 resamples, seed 370), the
+3 h null check, and the decision rule:

- **Supported:** the lower bound of the 95% CI is above 0.52 and the null check's CI includes 0.5.
- **Not supported:** the upper bound is below 0.53.
- **Inconclusive:** anything else.

The frozen code (`src/aircraft.js`, `score.js`, `label.js`, `pool.js`, `analyze.js`, `run-day.sh`, hashes in `CODE.sha256`)
is not changed.

## What is new

1. **The 2014 list.** `src/stations-2014.js` reads every WSPR spot from 7 March 2014 00:00 to 9 March 2014 00:00 UTC from
   wspr.live: 556,886 spots, 1,119 call signs, 44,006 (transmitter, receiver, band) paths. It writes
   `results/stations-2014.json` (each call sign's median position, and the paths). Built before this protocol was written;
   it contains no 2026 data.
2. **The subsets** (`src/filter-2014.js`, applied to the pooled study files, before `analyze.js`):
   - **Primary, "2014 stations":** links whose transmitter and receiver call signs are both in the 2014 list, each within
     50 km of its 2014 median position.
   - **Secondary, "2014 paths":** links whose exact (transmitter, receiver, band) path is in the 2014 list.
3. **Study days.** The reserve days of the original seeded draw (`PROTOCOL.md` section 10), in order, none of them
   downloaded or looked at before: **2026-11-25, 2026-11-20, 2026-11-04, 2026-11-17.** If the primary subset has fewer than
   2,000 crossings with controls, the next reserve days (2026-10-22, 10-09, 10-14, 10-27) are added in that order before
   any AUC is computed, and that is reported.

## Analyses

- **Primary:** 777, D = 5 km, S1, on the "2014 stations" subset; with its +3 h null check.
- **Secondary (reported in full whatever they show):** the same on the "2014 paths" subset with its null check; S2 on the
  "2014 stations" subset; the path-length, path-position and band strata that `analyze.js` reports for each.

## What the result can and cannot say

It tests whether, in 2026, the stations and paths that existed in March 2014 show aircraft crossings. It does not
reproduce 2014 radio conditions (solar cycle 24 was near its maximum in 2014, and 2026 is past the cycle 25 maximum), and
it cannot test individual 2014 spots, because there is no open ADS-B record for 2014 over the Indian Ocean.

## Order of work

1. This file, `src/stations-2014.js`, `src/filter-2014.js` and `results/stations-2014.json` are committed and pushed, with
   their hashes.
2. `sh src/run-day.sh <day>` for each study day, `node src/pool.js data/study2014 data/<days>`.
3. `node src/filter-2014.js data/study2014 data/s2014-stations stations` and `... data/s2014-pairs pairs`.
4. `node src/analyze.js` on each subset, with and without the null labels, and the results published unchanged in
   `RESULTS-2014.md` and `results/2014-*.json`.
