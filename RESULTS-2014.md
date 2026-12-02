# Results of the follow-up test: the 2014 stations and paths

Run on 2 December 2026 under `PROTOCOL-2014.md` v1.0 (locked 13:13:31 UTC, commit b4e70da, before any data for the
study days was downloaded). The frozen pipeline was unchanged (hashes checked against `CODE.sha256` before the run). Every
number below is copied from the `results/2014-*.json` files, which are the analyser's unedited output. 10,000
cluster-bootstrap resamples over links, seed 370.

## Verdict

**Not supported.** On links between stations that were on the air on the MH370 nights (7–8 March 2014), at the same
places, the primary AUC is **0.4915 (95% CI 0.4769 to 0.5061)**. The decision rule fixed in advance says "not supported"
when the upper bound is below 0.53; it is 0.5061. The +3 h null check gives 0.4959 (0.4817 to 0.5103), which includes
0.5, so the result is valid.

On the exact paths that existed on those nights the sample is small but the answer is the same: AUC 0.4739
(0.4362 to 0.5125).

In plain words: the stations that were on the air when MH370 disappeared, observing real aircraft in 2026, show no sign
of the aircraft that crossed their paths.

## Sample

Study days, the first four reserve days of the original seeded draw, in order: 2026-11-25, 2026-11-20, 2026-11-04,
2026-11-17. Before any AUC was computed, the primary subset was checked to have at least 2,000 crossings with controls
(it had 3,046), so no further reserve days were added. Only that count was read; the AUC was not looked at.

| Subset | Links kept (of 422,437) | Crossings with controls | Links with crossings |
|---|---:|---:|---:|
| 2014 stations (primary) | 1,449 | 3,046 | 345 |
| 2014 paths (secondary) | 247 | 416 | 56 |

The 2014 list (`results/stations-2014.json`): 556,886 spots on 7–8 March 2014, 1,119 call signs, 44,006 paths.

## Results (777, D = 5 km)

| Analysis | Crossings | AUC (95% CI) | Null +3 h: crossings | Null: AUC (95% CI) |
|---|---:|---|---:|---|
| **2014 stations, S1 (primary)** | 3,046 | **0.4915 (0.4769–0.5061)** | 2,773 | 0.4959 (0.4817–0.5103) |
| 2014 stations, S2 (drift) | 3,046 | 0.4992 (0.4938–0.5044) | | |
| 2014 paths, S1 | 416 | 0.4739 (0.4362–0.5125) | 387 | 0.4924 (0.4594–0.5276) |

Strata, 2014 stations, S1 (real labels):

| Stratum | Crossings | AUC |
|---|---:|---|
| Path < 1,000 km | 2,114 | 0.4883 |
| Path 1,000–3,000 km | 732 | 0.4890 |
| Path > 3,000 km (multi-hop) | 200 | 0.5350 (0.4694–0.5928) |
| Within 10% of a path end | 575 | 0.4964 |
| Middle 80% of the path | 2,471 | 0.4903 |

By band, 2014 stations, S1: 0.4729 to 0.5514; the highest is the band with the fewest crossings (97 crossings,
0.5514, CI 0.4465–0.6429). No stratum or band has a CI lower bound above 0.5. The long-path stratum's 0.535 rests on 200
crossings on 17 links and its interval includes 0.5. In the null check the same stratum gives 0.4549, so values of this
size occur by chance at this sample size.

## What this adds

The main test (`RESULTS.md`) answered the question for the whole 2026 network. This follow-up answers the obvious
objection that 2026 is not 2014: on the stations and paths of the MH370 nights, the result is the same.

It still uses 2026 radio conditions and 2026 aircraft. No open ADS-B record exists for 2014 over the Indian Ocean, so the
2014 spots themselves cannot be tested this way.

## Reproduce

```
node src/stations-2014.js
sh src/run-day.sh 2026-11-25   # and 2026-11-20, 2026-11-04, 2026-11-17
node src/pool.js data/study2014 data/2026-11-25 data/2026-11-20 data/2026-11-04 data/2026-11-17
node src/filter-2014.js data/study2014 data/s2014-stations stations
node src/filter-2014.js data/study2014 data/s2014-pairs pairs
node src/analyze.js data/s2014-stations/links.json data/s2014-stations/scores.tsv data/s2014-stations/labels.tsv --boot 10000
```
