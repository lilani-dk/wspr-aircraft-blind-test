# Can WSPR detect aircraft? A pre-registered blind test

An independent test of the claim that the WSPR amateur-radio network can detect aircraft crossing a transmitter–receiver path
("WSPR trip wires"), the method used to propose a crash location for Malaysia Airlines flight MH370 (29.128°S 99.934°E).

**Result (29 November 2026): not supported.** Over 2,062,597 Boeing 777 crossings on 8 pre-drawn days, the AUC is 0.5011
(95% CI 0.5005–0.5016), against 0.59–0.60 claimed; the +3 h null check gives 0.4997. Full numbers in **[RESULTS.md](RESULTS.md)**; a plain-language summary in **[EXPLAINER.md](EXPLAINER.md)**.

**Follow-up (2 December 2026): also not supported on the 2014 stations.** On links between stations that were on the air on
the MH370 nights, the AUC is 0.4915 (95% CI 0.4769–0.5061) over 3,046 crossings, pre-registered in
[PROTOCOL-2014.md](PROTOCOL-2014.md). Details in **[RESULTS-2014.md](RESULTS-2014.md)**.

**Single flight (2 December 2026): the QTR901 case study, claimed level ruled out.** On the authors' own showcase flight
(Qatar Airways QTR901, Perth to Doha, 1 November 2022), with the real ADS-B track and the authors' own anomaly measure,
links the aircraft crossed are no more anomalous than links crossing 351 decoy tracks: AUC 0.4925 (95% CI 0.4576–0.5273),
against 0.57–0.58 claimed. Of the 110 links their table marks "present", none of the 104 found in the WSPR database is a direct-path crossing of the real
aircraft away from the stations themselves. Pre-registered in [PROTOCOL-QTR901.md](PROTOCOL-QTR901.md); details in **[RESULTS-QTR901.md](RESULTS-QTR901.md)**.

Published tests of that claim so far chose their windows and thresholds after seeing the data and had no matched controls. This
test fixes everything in advance:

- **[PROTOCOL.md](PROTOCOL.md):** the question, data, definitions, statistics and the decision rule ("supported", "not
  supported" or "inconclusive"), written before any study-day data was downloaded.
- **[draw-days.js](draw-days.js):** the seeded draw of the 8 study days.
- **[PROTOCOL.sha256](PROTOCOL.sha256):** the SHA-256 of both files when the protocol was locked (29 November 2026, 03:44 UTC).
  This commit is the public timestamp.

Data: [wspr.live](https://wspr.live) (WSPR spots) and [adsb.lol](https://adsb.lol) historical ADS-B traces, both public.
The analysis code and the results will be added here, unchanged by the outcome.
