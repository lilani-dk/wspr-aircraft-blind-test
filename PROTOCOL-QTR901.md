# Single-flight test: Qatar Airways QTR901, Perth to Doha, 1 November 2022

Version 1.0, written 2 December 2026, before any WSPR signal data (SNR or drift) for 1 November 2022 was downloaded or
looked at. The SHA-256 of this file and of the code is recorded in `PROTOCOL-QTR901.sha256`; this commit is the public
timestamp.

## Why

Godfrey, Coetzee and Maskell published a case study of this flight on 8 June 2023 ("Flight QTR901 GDTAAA WSPRnet Analysis
– Case Study", 230 pages, and a results table, `Results-Table-QTR901-Case-Study-Published.xlsx`). It is the case most
often cited as proof that WSPR tracks a Boeing 777. They report an AUC of 0.58 over 244 observations (0.57 for SNR only,
0.63 to 0.67 in turns and climbs). My two blind tests (`RESULTS.md`, `RESULTS-2014.md`) found no signal over millions of
crossings, so the obvious question is what this one flight shows when it is tested the same way.

## What is known before the test

- **The true track.** The aircraft flew as ATC call sign QTR24C (ICAO 06a2b3, A7-BEO, B77W). The ADS-B Exchange free
  sample day for 1 November 2022 (snapshots every 5 s, worldwide) has it: dense ADS-B from the Perth gate to 15:55:50 UTC
  (29.16°S 110.29°E), position reports at route waypoints over the ocean (16:22 to 19:08, including 17:20–17:21 at about
  20.9°S 102.6°E in the step climb and 18:31 at 12.90°S 97.29°E before Cocos), and dense ADS-B again from 21:25 to 22:33
  (Sri Lanka to the Arabian Sea). `qtr901/track.js` writes `results/qtr901-track.json` (376 fixes).
- **What I have looked at.** The authors' report text and results table, the ADS-B track, and the station locators of six
  links in their 15:08 table (no SNR or drift). Those six show the issue the test is built around: the table counts as
  "present" links such as G0VCA→DF1DR (England to Germany, 655 km), which passes within a few km of the aircraft near
  Perth only on its long path, about 39,400 km round the world, and links ending at VK6WR, a receiver 10 km from Perth
  airport.
- **Practice run.** The code was run on 8 November 2022, a day this aircraft was not there, using this flight's track
  and times. That day is not part of the result. It gave 56 dense and 96 route slots and 315 primary "crossings": AUC
  0.505 (95% CI 0.472–0.538), null check 0.506, so the CI is narrow enough to tell 0.50 from the claimed 0.57. Two
  things it already showed: 312 of the 315 crossings are on the long path only, and the authors' detection rule (2
  anomalous links within 1 nmi) fires in most slots for a track where no aircraft was, about as often as for the decoys.
  With an injected effect (+2 dB on half of the "crossing" spots) the test gave AUC 0.543 (0.510–0.577), "inconclusive", rank p 0.017; with +3 dB on half, about the size claimed, AUC 0.575 (0.542–0.608), "signal found", rank p 0.003. So an effect at the claimed level would be seen.

## Question

Do WSPR links that the aircraft really crossed look more anomalous, by the authors' own measure, than links crossing
anywhere else at the same moment?

## Data

- **WSPR spots:** every spot in wspr.live for 1 November 2022 12:00 UTC to 2 November 2022 02:00 UTC (the slots below
  ±3 h), downloaded by `qtr901/spots.js`.
- **Aircraft:** `results/qtr901-track.json`, as above.

## Definitions

- **Slot:** a 2-minute WSPR slot starting at t; the transmission runs from t + 1 s to t + 111.6 s. The aircraft's
  position is taken at 12 evenly spaced times in that span.
- **True position.** "Dense" where the two ADS-B fixes around that time are at most 120 s apart (linear interpolation).
  "Route" where they are at most 60 minutes apart over the ocean (south of 8.5°S): along the filed route through the
  waypoints between them (25S106E, 24S105E, 20S102E, 17S100E, Cocos, 09S094E) at constant speed. A slot is used only if
  all 12 times have a true position and the aircraft is airborne.
- **Crossing:** the link's whole great circle (short path or long path, as the authors count both) passes within D of
  the aircraft during the transmission. D = 2 nmi (3.704 km), the authors' own first cut.
- **Anomaly score (the authors' measure):** the spot's SNR minus the mean SNR of the same link (transmitter, receiver,
  band) over ±3 h, divided by the standard deviation, as an absolute value. At least 10 spots in the window. A spot with
  score ≥ 0.75 is "anomalous" in their sense.
- **Decoys:** the true track rotated in longitude by 5°, 6°, … 355° (351 decoys): the same latitudes, slots and times,
  so the same propagation conditions and network, but away from this aircraft.

## Primary analysis

All slots with dense truth (the departure from Perth and the leg past Sri Lanka). Crossings at D = 2 nmi, links with
6-character locators at both ends (position error about ±2.5 km), and both ends at least 100 km from the aircraft (a link
that ends next to the aircraft is a station, not a crossing).

The measure is the AUC: the chance that a real crossing's score is higher than a decoy crossing's score. 95% CI from
10,000 cluster-bootstrap resamples over the real crossings' links (seed 370). Also reported: the rank of the real AUC
among the 351 decoy AUCs (each decoy against the others).

**Null check:** the decoy at 180° tested against the other decoys the same way; its CI must include 0.5.

**Decision, fixed now:**
- **Signal found:** the CI lower bound is above 0.52 (and the null check is valid).
- **Claimed level ruled out:** the CI upper bound is below 0.57, the authors' own AUC for SNR on this flight.
- **Inconclusive:** anything else. One flight gives a small sample, so this outcome is possible and will be reported
  as such.

## Secondary analyses (all reported, whatever they show)

1. D = 1 nmi.
2. The authors' own 23 slots (15:08–15:38, 17:22–17:26, 18:32–18:38), with dense or route truth.
3. All links (4-character locators and links ending near the aircraft kept), as the authors did.
4. Drift instead of SNR: |drift − the link's median drift over ±3 h|.
5. Short-path crossings only, and long-path crossings only.
6. Departure only (before 16:00) and the Sri Lanka leg only (after 21:00).
7. The authors' detection rule: a slot with at least 2 anomalous links within 1 nmi. The count for the real track
   against the 351 decoys.

## The authors' table (descriptive, not a test)

For each of the 244 rows in the authors' table, `qtr901/audit.js` finds the spot in wspr.live, recomputes the score, and
measures how far the link's short and long paths really were from the aircraft in that slot. It reports how many
"present" rows were crossings on the short path, only on the long path, or not crossings at all, and how many links that
truly crossed in their slots are not in the table. The authors' table is not redistributed here; it is linked.

## Limits

- One flight. Even a clear answer is about this flight and this measure.
- Station positions come from the WSPR locators, not the authors' private antenna list.
- "Route" truth (17:22–18:38) is a model between real position reports. It is used only in secondary 2.
- wspr.live holds the WSPR database as it is now. The authors used wspr.rocks in 2023, which reads the same source.

## Order of work

1. This file, `qtr901/*.js` and `results/qtr901-track.json` are committed and pushed with their hashes.
2. `node qtr901/spots.js 2022-11-01T12:00 2022-11-02T02:00 data/qtr901/spots.tsv`
3. `node qtr901/test.js data/qtr901/spots.tsv results/qtr901-track.json 2022-11-01 results/qtr901-test.json`
4. `node qtr901/xlsx2tsv.js <unzipped xlsx folder> > data/qtr901/their-table.tsv`, then `node qtr901/audit.js data/qtr901/their-table.tsv data/qtr901/spots.tsv results/qtr901-track.json 2022-11-01 results/qtr901-audit.json`.
5. Results published unchanged in `RESULTS-QTR901.md` and `results/qtr901-*.json`.
