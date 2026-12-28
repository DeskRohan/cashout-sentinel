# Appendix A PRD

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix A · PRD — Product Requirements Document
(1 of 2)
 Field         Detail

 Product        CashOut Sentinel

 Problem        SIH26184 — predict likely cash withdrawal locations from cybercrime complaints

 Users          I4C officers, state LEA supervisors, investigators, bank nodal officers, auditors

 Goal           Actionable, explainable cash-out predictions early enough to block funds / watch ATMs

 Non-goals      Citizen complaint filing (NCRP does this), automatic account freezing, real-data processing in demo



User stories
    As an investigator, I upload a complaint trail and get top-3 likely cash-out ATMs with reasons and a
    time window, so I can deploy a watch team.

    As a bank nodal officer, I receive hold requests only for my bank's flagged accounts and acknowledge
    them, so funds are blocked before withdrawal.

    As an LEA supervisor, I see jurisdiction hotspots filtered by time/category, so I can allocate teams.

    As an I4C officer, I see cross-state trends and escalations, so coordination happens in one system.
    As an auditor, I can trace every view, alert and export, so the system is accountable.







Appendix A · PRD (2 of 2)
Functional scope (MVP)
    CSV ingestion with validation; complaint + trail storage; ML scoring with reason codes; GIS heatmap
    with filters; alert centre with ack/close; bank view; evidence export with hash; audit log; admin
    thresholds; feedback recording.


Success metrics

 Metric               MVP target (synthetic hold-out)                  Why it matters

 Precision@3          Report honestly; aim ≥ 0.60 on synthetic hold-   Officer trust: top-3 must usually contain the real
                      out                                              point

 Median lead          ≥ 15 minutes before planted cash-out             Time to act is the product
 time

 False-alert rate     Tracked per officer/day; threshold-tuned         Prevents alert fatigue

 Ack rate             ≥ 90% of critical alerts acknowledged in demo    Coordination actually closes



Assumptions and constraints
    Synthetic data only; all-free stack; single-city demo geography expandable by ATM registry import;
    officer-in-the-loop always.

    Deadline for this SIH cycle (30 Sep 2026) has passed — product doubles as portfolio/interview project.
```
