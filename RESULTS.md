# Results: can WSPR detect aircraft crossing a radio path?

Run on 29 November 2026 under `PROTOCOL.md` v1.3 (v1.2 and v1.3 changed only how files are read and how labels are stored,
verified byte-identical against the frozen v1.1 code; see section 11). Every number below is copied from the JSON files in
`results/`, which are the analyser's unedited output. 10,000 cluster-bootstrap resamples over links, seed 370.

## Verdict

**Not supported.** The primary AUC is **0.5011 (95% CI 0.5005 to 0.5016)**. The decision rule fixed in advance says "not
supported" when the upper bound is below 0.53; it is 0.5016. The +3 h null check gives 0.4997 (0.4992 to 0.5003), which
includes 0.5, so the pipeline is not biased and the result is valid.

In plain words: in the 2-minute slot when a Boeing 777 crosses a WSPR path, that path's signal-to-noise ratio is, in practice,
no more unusual than in nearby slots on the same path with no widebody near it. The AUC sits 0.0011 above chance. With two
million crossings even that is distinguishable from zero, but it is about 1/80 of the effect the proponents and DSTA report
(AUC 0.59 to 0.60), and far too small to single out one aircraft. On the pilot day the same pipeline picked up an injected
effect of AUC 0.504 (section 11, v1.1), so an effect of the claimed size would have been obvious.

## Sample

8 study days (drawn in advance): 2026-10-05, 10-12, 10-28, 11-01, 10-10, 11-07, 10-30, 10-01.

| Day | WSPR spots | Links (20+ spots) | Scored spots | Widebodies > 20,000 ft | of which 777 |
|---|---:|---:|---:|---:|---:|
| 2026-10-05 | 7,168,652 | 94,203 | 2,483,233 | 4,620 | 1,153 |
| 2026-10-12 | 5,950,038 | 81,628 | 2,026,708 | 4,597 | 1,154 |
| 2026-10-28 | 7,350,121 | 99,579 | 2,575,677 | 4,695 | 1,175 |
| 2026-11-01 | 6,600,639 | 87,943 | 2,311,430 | 4,597 | 1,187 |
| 2026-10-10 | 5,976,297 | 79,835 | 2,087,682 | 4,717 | 1,181 |
| 2026-11-07 | 8,343,251 | 113,431 | 2,860,794 | 4,637 | 1,189 |
| 2026-10-30 | 7,416,828 | 100,593 | 2,579,920 | 4,773 | 1,189 |
| 2026-10-01 | 6,484,754 | 89,416 | 2,204,500 | 4,838 | 1,177 |

Primary analysis: **2,062,597 crossings with at least 4 control slots, on 186,407 links** (a link counts separately per day).

## Primary analysis and null check (777, D = 5 km, S1 = |SNR − baseline median|)

| Subset | Real: crossings | Real: AUC (95% CI) | Null +3 h: crossings | Null: AUC (95% CI) |
|---|---:|---|---:|---|
| **All** | 2,062,597 | **0.5011 (0.5005–0.5016)** | 1,830,987 | 0.4997 (0.4992–0.5003) |
| Path < 1,000 km | 736,274 | 0.5005 (0.4996–0.5014) | 693,212 | 0.4993 (0.4984–0.5003) |
| Path 1,000–3,000 km | 1,016,309 | 0.5016 (0.5009–0.5024) | 873,741 | 0.4997 (0.4989–0.5006) |
| Path > 3,000 km (multi-hop) | 310,014 | 0.5004 (0.4990–0.5018) | 264,034 | 0.5009 (0.4993–0.5024) |
| Within 10% of a path end | 455,588 | 0.5007 (0.4997–0.5017) | 400,204 | 0.5001 (0.4990–0.5012) |
| Middle 80% of the path | 1,607,009 | 0.5011 (0.5006–0.5017) | 1,430,783 | 0.4996 (0.4990–0.5003) |

By band (bands with 30+ crossings), real labels: the AUC lies between 0.4497 and 0.5199. Every band with more than 2,000
crossings lies between 0.4991 and 0.5046, and no band's CI lower bound is above 0.508. The extremes are bands with
42 to 1,087 crossings and wide intervals. Full per-band numbers are in `results/primary-777-d5-S1.json`.

## Secondary analyses (section 6, reported in full)

| Analysis | Crossings | AUC all (95% CI) | Path > 3,000 km | Near path ends | Band AUC range |
|---|---:|---|---|---|---|
| S2, drift | 2,062,597 | 0.5000 (0.4998–0.5001) | 0.4998 (0.4994–0.5001) | 0.5000 (0.4997–0.5003) | 0.4911–0.5013 |
| S1 ≥ 2 dB | 2,062,597 | 0.5009 (0.5005–0.5014) | 0.5006 (0.4995–0.5017) | 0.5004 (0.4996–0.5012) | 0.4730–0.5152 |
| S1 ≥ 3 dB | 2,062,597 | 0.5011 (0.5007–0.5015) | 0.5006 (0.4995–0.5017) | 0.5011 (0.5003–0.5019) | 0.4711–0.5074 |
| S2 ≥ 1 Hz/min | 2,062,597 | 0.5000 (0.4998–0.5001) | 0.4997 (0.4994–0.5001) | 0.5000 (0.4997–0.5003) | 0.4911–0.5009 |
| S1 ≥ 2 dB or S2 ≥ 1 | 2,062,597 | 0.5009 (0.5005–0.5014) | 0.5005 (0.4994–0.5016) | 0.5005 (0.4997–0.5013) | 0.4641–0.5144 |
| All widebodies, S1 | 1,546,354 | 0.5004 (0.4997–0.5011) | 0.4986 (0.4965–0.5006) | 0.5004 (0.4992–0.5016) | 0.4876–0.5084 |
| D = 2 km, S1 | 1,619,258 | 0.5011 (0.5005–0.5016) | 0.5007 (0.4992–0.5023) | 0.5005 (0.4994–0.5016) | 0.4728–0.5058 |
| D = 10 km, S1 | 2,734,523 | 0.5011 (0.5007–0.5016) | 0.5006 (0.4993–0.5019) | 0.5009 (0.5000–0.5018) | 0.4721–0.5179 |

The widebody class has fewer crossings than the 777 class although it contains it: its clean slots must be free of every
widebody within 20 km, so fewer crossings keep 4 control slots. The decode-rate analysis (item 6) was dropped in v1.1 before
any study-day data was seen.

No secondary analysis, stratum or band reaches the 0.52 lower bound that would have counted as support for the primary
question; the largest CI lower bound among all subsets and bands with 1,000+ crossings is 0.5030 (S1 ≥ 3 dB, 5 MHz band, AUC 0.5074).

## What this does and does not show

- In 2026, with ADS-B showing exactly where each aircraft was, a large aircraft crossing a WSPR path leaves no usable trace
  in that path's reported SNR or drift: not on long multi-hop paths, not near the path ends, on no band, and at no crossing
  distance tested (2, 5, 10 km).
- This removes the empirical basis for tracking aircraft with WSPR reports, and with it the basis for placing MH370 at
  29.128°S 99.934°E by this method, unless a mechanism is shown that works only on paths or conditions this test did not cover
  (for example 2014 station density, or a specific selection of links).
- It tests reported WSPR spots as published (SNR to 1 dB, drift to 1 Hz/min, one spot per 2-minute slot). It does not test
  raw radio recordings at finer resolution, which WSPR does not publish.

## Reproduce

```
sh src/run-day.sh <day>                      # for each of the 8 study days
node src/pool.js data/study data/<day> ...   # in draw order, as listed above
sh src/run-analysis.sh primary-777-d5-S1 labels.tsv
sh src/run-analysis.sh null-777-d5-S1 labels-null.tsv
sh src/run-analysis.sh sec-777-d5-S2 labels.tsv --score S2   # and so on, see results/ for the names and options
```

Data: WSPR spots from wspr.live (wsprnet.org database). Aircraft positions from adsb.lol `globe_history`, licensed under the
Open Database License (ODbL).
