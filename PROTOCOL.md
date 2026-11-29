# Pre-registered blind test: can WSPR detect aircraft crossing a radio path?

Version 1.0, written 29 November 2026, before any study-day data was downloaded or looked at.
The SHA-256 of this file is recorded in `PROTOCOL.sha256` at the time of writing. Any later change is a new version with its
reasons listed at the end, and the analysis reports which version it followed.

## 1. Question

Richard Godfrey and co-authors claim that anomalies in WSPR (Weak Signal Propagation Reporter) amateur-radio reports reveal
aircraft crossing the great-circle path between a transmitter and a receiver ("trip wires"), and use this to place MH370 at
29.128°S 99.934°E. Published tests so far are unblinded, chose their windows and thresholds after seeing the data, and have no
matched controls. This test asks one narrow question with a design fixed in advance:

**Is a WSPR link's reported signal-to-noise ratio (SNR), or its drift, more anomalous in the 2-minute slot when a large aircraft
crosses the link's path than in nearby slots on the same link when none does?**

## 2. Data

- **WSPR:** all spots in `wspr.rx` from wspr.live (public ClickHouse, non-commercial use): time, band, tx/rx call sign and
  locator coordinates, distance, SNR (dB), drift (Hz/min).
- **Aircraft:** adsb.lol `globe_history` daily archives (`*-planes-readsb-prod-0`): per-aircraft traces with position, barometric
  altitude, time and ICAO type code.
- **Study days:** 8 UTC days drawn without replacement from 1 October 2026 to 25 November 2026 by a seeded pseudo-random draw
  (JavaScript, mulberry32, seed 3700000370). The draw is run once, its output pasted into section 10 before any study-day
  download, and never redrawn.
- **Pilot day:** 2 November 2026, used only to build and debug the pipeline. It is excluded from every confirmatory result and
  reported separately.

## 3. Definitions

- **Link:** a (transmitter call sign, receiver call sign, band) triple with at least 20 spots on the study day. Path = the great
  circle between the transmitter and receiver coordinates given in the spot (locator centres).
- **Slot:** a WSPR 2-minute period starting at an even UTC minute. The transmission occupies about the first 111 seconds.
- **Target aircraft (primary):** ICAO type B772, B773, B77L, B77W (Boeing 777 family, as MH370), barometric altitude above 20,000 ft.
- **Target aircraft (secondary):** any widebody: the 777 types plus B744, B748, B762, B763, B764, B788, B789, B78X, A332, A333,
  A338, A339, A359, A35K, A388.
- **Crossing:** a target aircraft whose position, linearly interpolated within its trace, comes within **D = 5 km** (horizontal
  distance) of the path at any time inside the slot's first 111 seconds, at a point between 2% and 98% of the path length.
  5 km matches the ±5 km "trip-line" used in published WSPR detection work.
- **Clean slot:** a slot on the same link with no target aircraft within **20 km** of the path at any time in the slot. Other
  aircraft may be present (in busy airspace a long path is almost never empty); this makes the test conservative only if small
  aircraft also cause anomalies, which the proponents' own detection claims would imply.
- **Control slots for a crossing:** the clean slots on the same link within ±30 minutes of the crossing slot, excluding ±4 minutes
  around it. A crossing needs at least 4 control slots with spots to enter the analysis.

## 4. Anomaly scores (computed for every spot before labels are joined)

For a spot at slot t on a link, the **baseline** is taken from that link's spots in [t − 30 min, t + 30 min], excluding
[t − 4 min, t + 4 min]; at least 6 such spots are needed, else the spot has no score.

- **S1, primary:** |SNR − median(baseline SNR)|, in dB.
- **S2:** |drift − median(baseline drift)|, in Hz/min.
- **Binary variants (secondary):** S1 ≥ 2 dB; S1 ≥ 3 dB; S2 ≥ 1 Hz/min; S1 ≥ 2 dB or S2 ≥ 1.
- **Decode outcome (secondary):** whether a spot exists for the link in the slot (a missing decode might be a fade).

Scoring code reads only WSPR spots. It never sees aircraft data or labels; labels are joined in a separate step after all scores
are written to disk.

## 5. Primary analysis

- **Statistic:** the stratified AUC for S1, crossing slots against their own control slots. For each crossing, the share of its
  control slots whose S1 is lower (ties count half); the AUC is the mean of these over all crossings. 0.5 = no effect.
- **Confidence interval:** 95% by cluster bootstrap over links (10,000 resamples, seed 370).
- **Null check:** the same analysis with all aircraft times shifted by +3 hours (placebo crossings that keep the geometry and
  the traffic density but break the timing). It should give about 0.5; if it does not, the pipeline is biased and the primary
  result is reported as invalid.
- **Decision rule, fixed now:**
  - **Supported:** the lower bound of the 95% CI is above 0.52 and the null check's CI includes 0.5.
  - **Not supported:** the upper bound is below 0.53. Any effect, if present at all, is too small to track an aircraft.
  - **Inconclusive:** anything else. The result is then reported as inconclusive, with the sample size a decisive answer
    would need.

## 6. Secondary analyses (reported in full whatever they show)

1. S2 (drift), and each binary variant, with the same AUC method.
2. Widebody target class instead of 777 only.
3. Strata by path length: under 1,000 km; 1,000 to 3,000 km; over 3,000 km (multi-hop paths, like the long paths used for MH370).
4. Strata by crossing position: within 10% of either end of the path (where forward scatter is physically strongest) against the middle 80%.
5. Strata by band (each band with 30 or more crossings).
6. Decode rate in crossing slots against control slots.
7. Sensitivity: D = 2 km and D = 10 km.

No other analyses are presented as tests. Anything else is labelled exploratory.

## 7. Expected sample and power

Rough expectation, to be checked on the pilot day: several thousand 777 crossings across 8 days on European and North American
links. With 2,000 crossings and their controls, a true AUC of 0.55 (weaker than the 0.59–0.60 reported by the proponents and
DSTA) gives a 95% CI of about ±0.015, which the decision rule separates from 0.5. If the pilot shows fewer than 1,000 crossings
are likely, more study days are drawn with the same seed (continuing the same sequence) before any study-day analysis, and the
change is recorded in section 11.

## 8. What the result can and cannot say

- It tests whether an aircraft crossing a WSPR path changes that path's reports in a detectable way, in 2026 conditions, where
  ADS-B shows exactly where aircraft were.
- **Not supported** removes the empirical basis for WSPR aircraft tracking, and with it the 29.128°S point, unless the
  proponents show a detection mechanism that only works on paths this test does not cover.
- **Supported** shows a detectable effect. It would not by itself validate the 2014 MH370 reconstruction, which also depends on
  2014 station density, link selection and how anomalies were chained into a track.

## 9. Blinding and integrity

- This protocol, the study-day draw and the code are fixed before study-day data is downloaded. The code's SHA-256 is recorded
  before the confirmatory run.
- Scoring is automatic and blind to labels (section 4). No spots, links or crossings are removed after labels are joined;
  exclusions are only those defined above.
- All code, the protocol and the results are kept together and published unchanged, whatever the outcome.

## 10. Study days (filled in by the seeded draw, before downloading)

Draw from `draw-days.js` (1 Oct to 25 Nov 2026, the pilot day 2 Nov left out), run once on 29 November 2026:

- **Study days, in draw order:** 2026-10-05, 2026-10-12, 2026-10-28, 2026-11-01, 2026-10-10, 2026-11-07, 2026-10-30, 2026-10-01.
- **Reserve, in order (used only under section 7):** 2026-11-25, 2026-11-20, 2026-11-04, 2026-11-17, 2026-10-22, 2026-10-09,
  2026-10-14, 2026-10-27.

Disclosure: before this protocol was written, one access check counted the WSPR spots in the first hour of 1 November 2026
(247,918) and listed three arbitrary rows from 9 November. No SNR analysis and no aircraft data were looked at.

## 11. Changes

### Version 1.1 (29 November 2026), from the pilot day only, before any study-day data was downloaded

1. **Sample size.** The pilot day alone had 255,782 crossings with controls (section 7 expected a few thousand over 8 days). No
   reserve days are needed. The 8 study days stand.
2. **Decode-rate analysis dropped (section 6, item 6).** A missing spot mostly means the transmitter did not transmit in that
   slot (WSPR stations transmit in a random ~20% of slots). Without each station's transmit schedule a fade cannot be told
   from silence, so this outcome cannot be measured cleanly. It is not run.
3. **Definitions made explicit.** A slot with a target aircraft within 20 km but not a crossing (more than D km away, or at a
   point outside 2-98% of the path) is neither a crossing nor a clean slot, and is left out. The labelling step reads the
   (link, time) keys of existing spots so that only those pairs are kept; it never reads SNR, drift or scores.
4. **Validation checks added (pilot day only, never run on study days):**
   - *Positive control.* Adding +3 dB to 30% of the crossing spots raised the AUC to 0.537 (95% CI 0.535–0.539), and +1 dB to
     20% raised it to 0.5043 (0.5027–0.5056). The pipeline detects effects far smaller than the 0.59–0.60 AUC reported by the
     proponents.
   - *Geometry.* An independent brute-force recomputation (haversine cross-track, every second) agreed on 40 of 40 sampled
     crossings (largest distance difference 0.10 km) and 40 of 40 clean slots.
   - *Null check on the pilot day.* Aircraft times +3 h: AUC 0.4997 (95% CI 0.4979–0.5013), 223,665 placebo crossings.
   - *Pooling.* Link ids are offset per day (day index × 1,000,000) and the analysis joins scores and labels on text keys,
     because numeric keys of pooled ids would pass JavaScript's exact-integer range.
5. **Pilot result, disclosed:** 777 crossings, D = 5 km, S1: AUC 0.5005 (95% CI 0.499–0.502, 1,000 bootstrap resamples),
   255,782 crossings on 23,745 links. The pilot is excluded from the confirmatory result, as planned.
6. **Code.** `src/aircraft.js`, `src/score.js`, `src/label.js`, `src/analyze.js` are the confirmatory pipeline; their SHA-256
   are in `CODE.sha256`, recorded before the study days are downloaded. `src/inject.js` and `src/verify-geometry.js` are the
   pilot checks.

### Version 1.2 (29 November 2026), during the study-day run, before any study-day result was computed or looked at

1. **Input reading in `src/score.js`.** Study day 2026-11-07 has 8,343,251 WSPR spots (552 MB of text), more than the longest
   string Node.js can hold, so the frozen scorer stopped with `ERR_STRING_TOO_LONG` on that day. The scorer now decodes the
   file in pieces cut at line ends instead of in one string. Nothing else changed: the same lines are read in the same order.
   Re-scoring study day 2026-11-01 with the new reader gave output byte-identical to the frozen code's (`day.scores.tsv` and
   `day.links.json`), checked with `cmp`. The other seven study days were scored by the v1.1 code and are not re-run.
   `CODE.sha256` now lists both hashes of `src/score.js`.

### Version 1.3 (29 November 2026), after pooling, before the confirmatory analysis was run

1. **Input reading and label storage in `src/analyze.js`.** The pooled files (up to 1.19 GB) pass Node.js's maximum string
   length, and the pooled labels (29,606,546 rows) pass the maximum size of one JavaScript Map (2^24 entries). The analyser now
   reads files in pieces cut at line ends, and stores labels per link, then per slot. The logic, the rows and their order are
   unchanged. On the pilot day the new code gave output byte-identical to the frozen v1.1 code for 777/D=5/S1 on the real
   labels (1,000 resamples) and for widebody/S2 on the +3 h labels (500 resamples), checked with `cmp`.
