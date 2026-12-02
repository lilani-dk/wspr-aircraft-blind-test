# Results: the QTR901 single-flight test

Run on 2 December 2026 under `PROTOCOL-QTR901.md` v1.0 (commit cbee4ba, pushed 20:51 UTC, before any WSPR signal data
for 1 November 2022 was downloaded). Code hashes checked against `PROTOCOL-QTR901.sha256` before the run. Every number
below is copied from `results/qtr901-test.json` and `results/qtr901-audit.json`, the scripts' unedited output.

The case study tested: R. Godfrey, H. Coetzee, S. Maskell, "Flight QTR901 GDTAAA WSPRnet Analysis – Case Study",
8 June 2023 ([PDF](https://www.dropbox.com/s/224qont4xrgv54u/Boeing%20777-300ER%20QTR901%20PER%20DOH%2001NOV2022%20Detection%20and%20Tracking%20-%208th%20June%202023.pdf?dl=0),
[results table](https://www.dropbox.com/scl/fi/8yeids90yajl5m3jkj7pf/Results-Table-QTR901-Case-Study-Published.xlsx?rlkey=qan3dfqptk0m1bzm0pn0ra9jw&dl=0)).
They report an AUC of 0.58 (0.57 for SNR).

## Verdict

**Claimed level ruled out.** Links the aircraft really crossed are no more anomalous, by the authors' own measure, than
links crossing 351 decoy tracks at the same moments: AUC **0.4925 (95% CI 0.4576 to 0.5273)**, 280 crossings on 268
links. The rule fixed in advance says "claimed level ruled out" when the upper bound is below 0.57; it is 0.5273. The
real track ranks in the middle of the decoys (rank p = 0.65). The null check (the decoy at 180° against the others)
gives 0.5317 (0.4987 to 0.5644), which includes 0.5, so the result is valid.

## The measure is theirs

The score is the authors' own: the spot's SNR against the same link's mean over ±3 h, in standard deviations. For the
149 rows of their table where the link had enough spots, my value matches theirs in size to 0.01 in 146. (Their sign is
the opposite of mine; the test uses the size only.)

## The true track

The aircraft flew as ATC call sign QTR24C (ICAO 06a2b3, A7-BEO). ADS-B Exchange's free sample day has 376 position fixes:
dense from the Perth gate to 15:56 UTC and from 21:25 to 22:33 (Sri Lanka to the Arabian Sea), and waypoint reports over
the ocean in between. That gives 56 slots with dense truth (the primary set) and 96 with route truth.

## Results

| Analysis | Crossings | AUC (95% CI) | Rank p among decoys |
|---|---:|---|---:|
| **Primary: D = 2 nmi, dense truth** | 280 | **0.4925 (0.4576–0.5273)** | 0.651 |
| D = 1 nmi | 231 | 0.4873 (0.4489–0.5261) | 0.750 |
| The authors' own 23 slots (dense + route truth) | 165 | 0.5132 (0.4666–0.5592) | 0.287 |
| All links (4-character locators, links ending near the aircraft) | 459 | 0.4951 (0.4680–0.5227) | 0.628 |
| Drift instead of SNR | 280 | 0.5107 (0.4927–0.5301) | 0.139 |
| Long-path crossings only | 279 | 0.4936 (0.4583–0.5286) | 0.639 |
| Short-path crossings only | 1 | (one crossing) | |
| Departure from Perth (before 16:00) | 192 | 0.5032 (0.4610–0.5437) | 0.409 |
| Sri Lanka to the Arabian Sea (after 21:00) | 88 | 0.4674 (0.4025–0.5316) | 0.906 |

Share of crossings that are "anomalous" in the authors' sense (score ≥ 0.75): 42.1% for the real track, 40.3% for the
decoys.

**The authors' detection rule** (at least 2 anomalous links within 1 nmi in one slot) fires in 25 of the 56 slots for the
real aircraft, and in 27.9 on average for the decoy tracks, where there was no aircraft; 62% of the decoys score as many
"detections" as the real flight or more.

**Short path versus long path.** Of the 280 primary crossings, 279 are on the long path only: the signal would have to go
the long way round the world for the aircraft to be on it. With the stations of 2022, almost no WSPR link's direct path
crosses the southern Indian Ocean near this flight.

## Audit of the authors' table

Using the true position in each slot (the authors used an estimate along the flight plan over the ocean) and the
stations' WSPR locators, the 110 rows they mark as "aircraft present" are:

| Class | Rows |
|---|---:|
| Short-path crossing within 2 nmi | **0** |
| Long path only within 2 nmi | 31 |
| The link ends near the aircraft (a station within 100 km, such as VK6WR at Perth) | 11 |
| Not within 2 nmi on either path | 62 |
| Spot not found in the WSPR database | 6 |

The 62 rows that are not crossings miss the real aircraft by a median of 44 km (13 within 10 km, where locator
precision could explain the miss; 16 more than 120 km). Example: at 15:08, G0VCA→DF1DR (England to Germany, 655 km) is
counted as present; its long path passes 25 km from the aircraft and its short path is 13,967 km away.

The other way round: in the authors' 23 slots, 361 links truly crossed the aircraft (either path, ends more than 100 km
away) and are not in their table. Of the 243 that can be scored, 104 (43%) are "anomalous" by their threshold, about the
same share as at the decoys.

## What this means

On the flight its authors chose to demonstrate the method, the real aircraft leaves no trace in WSPR: the links it
crossed look like links anywhere else, the detection rule fires as often where there was no aircraft, and the published
"present" links are, on the true track, long-path-only, station-adjacent or not crossings at all. It agrees with the two
larger blind tests (`RESULTS.md`, `RESULTS-2014.md`).

## Limits

- One flight; the primary sample is 280 crossings, so the CI is about ±0.035.
- Station positions come from WSPR locators (6-character: about ±2.5 km), not the authors' private antenna list.
- The audit is descriptive, not a test, and the authors' table is linked, not redistributed.

## Reproduce

```
HEX=06a2b3 node qtr901/scan.js 54000 58200 10 > data/qtr901/track-a.txt
HEX=06a2b3 node qtr901/scan.js 58200 86400 60 > data/qtr901/track-b.txt
node qtr901/track.js data/qtr901/track-a.txt data/qtr901/track-b.txt results/qtr901-track.json
node qtr901/spots.js 2022-11-01T12:00 2022-11-02T02:00 data/qtr901/spots.tsv
node qtr901/test.js data/qtr901/spots.tsv results/qtr901-track.json 2022-11-01 results/qtr901-test.json
node qtr901/xlsx2tsv.js <unzipped results table> > data/qtr901/their-table.tsv
node qtr901/audit.js data/qtr901/their-table.tsv data/qtr901/spots.tsv results/qtr901-track.json 2022-11-01 data/qtr901/audit-full.json
(results/qtr901-audit.json is that file with the authors' own columns left out)
```
