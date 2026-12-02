# The WSPR blind test in plain words

A short, non-technical summary of this repository. The full design is in [PROTOCOL.md](PROTOCOL.md) and every number in
[RESULTS.md](RESULTS.md).

## How the WSPR method is supposed to work

WSPR (Weak Signal Propagation Reporter) is an amateur-radio network. Thousands of stations send weak test signals, and
receivers log each signal they pick up, every 2 minutes, with its signal-to-noise ratio (SNR) and frequency drift.

Richard Godfrey and co-authors claim that when an aircraft crosses the straight path between a transmitter and a receiver,
it disturbs the signal, so the logged SNR or drift looks "anomalous". Chain enough of those "trip wires" together and you
can supposedly track a plane. That is how they place MH370 at 29.128°S 99.934°E.

## What I did

If the method works, it should work for planes whose positions we already know.

- I took **8 days of WSPR data** (October and November 2026). The days were picked at random by a seeded draw.
- I took the **real ADS-B tracks** of every Boeing 777 above 20,000 ft on those days.
- Each time a 777 passed within **5 km** of a WSPR path, I compared that path's signal in that 2-minute slot with the same
  path **5 to 30 minutes before and after**, when no 777 was near it.

That gives **2,062,597 crossings on 186,407 paths**.

## Why "blind" and "pre-registered"

Before downloading any of the study data, I wrote down the method, the days, the scoring and the pass/fail rule, and
published them with a timestamp. The scoring code never saw where the planes were. So I couldn't tune anything to get the
answer I wanted, in either direction.

Earlier tests of the method chose their time windows and thresholds after looking at the data, and had no matched
comparison slots.

## The result

The measure is simple: take a slot with a 777 crossing and a quiet slot on the same path. How often does the crossing slot
look more anomalous?

| | Share of the time |
|---|---|
| Pure chance | 50% |
| What published detection claims for the method correspond to | about 59–60% |
| **This test** | **50.11%** (95% range 50.05–50.16%) |
| Check: all plane times shifted by 3 hours (fake crossings) | 49.97% (chance, so the pipeline isn't biased) |

Nothing changed the result:
- short or long paths, including over 3,000 km like the MH370 paths;
- crossings near the ends of the path or in the middle;
- any radio band;
- drift instead of SNR;
- a crossing distance of 2, 5 or 10 km.

None came close to the claimed level.

**Could the test have seen an effect?** Yes. On a practice day, kept out of the results, I injected a fake effect: +1 dB on
20% of the crossings, far weaker than claimed. It was detected clearly.

## Bottom line

Under the rule fixed in advance, the claim is **not supported**. A 777 crossing a WSPR path leaves no usable trace in the
reported data. So there is no basis in the data for tracking a plane this way, including the 29.128°S location.

## Follow-up: the 2014 stations

The obvious objection is that 2026 isn't 2014. So I ran a second pre-registered test on four new days, keeping only
paths between stations that were on the air on the MH370 nights (7–8 March 2014), at the same places: 3,046 crossings.
Result: **49.15%** (95% range 47.7–50.6%), again chance, and again **not supported**. Details:
[RESULTS-2014.md](RESULTS-2014.md).

## Follow-up: the flight they published as proof (QTR901)

The authors' best-known single-flight case is Qatar Airways QTR901, Perth to Doha, 1 November 2022 (report of 8 June
2023, AUC 0.58 claimed). I found that flight's real track in free ADS-B data and tested it, again with the method fixed
and published before downloading the WSPR data, and this time with **their own** anomaly measure (my values match theirs
in 146 of 149 rows). I compared the links the plane really crossed with links crossing 351 fake copies of its track,
moved round the globe, at the same moments.

| | Share of the time |
|---|---|
| Pure chance | 50% |
| Claimed for this flight | 57–58% |
| **This test** | **49.25%** (95% range 45.8–52.7%) |

Their "detection" rule (two anomalous links within 1 nmi) fired about as often on the fake tracks, where there was no
plane, as on the real one. And checking their table against where the plane really was: of the 110 links they
mark as "aircraft present", 104 are in the WSPR database and none of those is a direct crossing away from the stations themselves. 31 pass only on the long path round the world (for example England to
Germany, "detected" over Perth), 11 end at a station next to the plane, and 62 miss it on both paths. Details:
[RESULTS-QTR901.md](RESULTS-QTR901.md).

## Limits

- This is 2026 data. The follow-up uses the 2014 stations, but 2026 radio conditions and 2026 aircraft.
- It tests the published spot data (SNR to 1 dB, one report per 2 minutes), which is all the MH370 analysis had too. It
  doesn't test raw radio recordings, which WSPR doesn't publish.

Data: WSPR spots from [wspr.live](https://wspr.live) (wsprnet.org database); aircraft positions from
[adsb.lol](https://adsb.lol), under the Open Database License (ODbL).
