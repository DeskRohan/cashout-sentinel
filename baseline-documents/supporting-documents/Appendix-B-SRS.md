# Appendix B SRS

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix B · DRD/SRS — Functional requirements
 ID       Requirement

 FR-      System shall authenticate users and route them by role (I4C, LEA, investigator, bank, auditor).
 01

 FR-      Investigator/admin shall upload complaints, transactions, ATM and withdrawal CSVs with schema validation
 02       and row-level error report.

 FR-      System shall mask account numbers on ingest and display; full numbers shall never be stored.
 03

 FR-      System shall build the money-trail graph per complaint (hops, amounts, dwell times).
 04

 FR-      ML service shall score candidate ATMs 0-100 with rank, time window, amount band and reason codes.
 05

 FR-      Predictions shall be versioned; re-scoring creates a new version, never overwrites.
 06

 FR-      Heatmap shall show grid risk cells + ATM markers with time/location/category/risk filters.
 07

 FR-      Alerts shall fire by threshold (≥80 critical, ≥60 high) to jurisdiction + bank targets.
 08

 FR-      Alert recipients shall acknowledge, escalate or close alerts with outcome.
 09

 FR-      Bank officers shall see only own-bank accounts, ATMs and hold requests.
 10

 FR-      Investigators shall record feedback (confirmed / false alarm / funds held) per prediction.
 11

 FR-      Case evidence export (PDF/CSV) shall include SHA-256 hash, model version and timestamp.
 12

 FR-      Every login, view, prediction, ack and export shall write an append-only audit entry.
 13

 FR-      Admin shall manage users/roles, ATM registry and alert thresholds.
 14

 FR-      Dashboard shall show KPIs: open cases, critical alerts, funds at risk, lead time, ack rate.
 15







Appendix B · SRS — Non-functional requirements +
design notes
 ID             Requirement

 NFR-01         Scoring one complaint completes in under 5 seconds on demo hardware.

 NFR-02         Heatmap renders 500 markers + heat layer without freezing a mid-range laptop.

 NFR-03         All traffic over HTTPS; secrets only in environment variables.

 NFR-04         Role checks enforced server-side on every endpoint (tested, Appendix E).

 NFR-05         UI body text ≥10pt; risk shown with text labels, not colour alone.

 NFR-06         System runs fully free: free tiers or local Docker; no paid dependency.

 NFR-07         CSV upload rejects files over 10 MB and reports every invalid row.

 NFR-08         Model + data version displayed wherever a prediction appears.

 NFR-09         Audit log is append-only; no role can edit or delete entries.

 NFR-10         Demo mode banners 'synthetic data' on every data screen.



Design notes
      API-first: Appendix C contract lets Stage-1 (FastAPI/Firebase) and Stage-2 (Spring Boot) swap without
      UI rewrite.

      Grid privacy: heatmap aggregates to geohash cells; exact victim locations are never plotted.
      Reason codes are a fixed vocabulary (RAPID_LAYERING, REPEAT_HOTSPOT, NIGHT_HOURS,
      NEW_MULE_ACCOUNTS, FAN_IN_RING, SAME_BANK_ATM, HIGH_AMOUNT) so reports stay
      consistent.
```
