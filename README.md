# Can WSPR detect aircraft? A pre-registered blind test

An independent test of the claim that the WSPR amateur-radio network can detect aircraft crossing a transmitter–receiver path
("WSPR trip wires"), the method used to propose a crash location for Malaysia Airlines flight MH370 (29.128°S 99.934°E).

Published tests of that claim so far chose their windows and thresholds after seeing the data and had no matched controls. This
test fixes everything in advance:

- **[PROTOCOL.md](PROTOCOL.md):** the question, data, definitions, statistics and the decision rule ("supported", "not
  supported" or "inconclusive"), written before any study-day data was downloaded.
- **[draw-days.js](draw-days.js):** the seeded draw of the 8 study days.
- **[PROTOCOL.sha256](PROTOCOL.sha256):** the SHA-256 of both files when the protocol was locked (29 November 2026, 03:44 UTC).
  This commit is the public timestamp.

Data: [wspr.live](https://wspr.live) (WSPR spots) and [adsb.lol](https://adsb.lol) historical ADS-B traces, both public.
The analysis code and the results will be added here, unchanged by the outcome.
