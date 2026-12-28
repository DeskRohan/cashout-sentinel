# Appendix E Test Plan and Test Cases

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix E · Test plan + test cases (1 of 3)
Test plan: unit tests for ML features/rules and frontend utilities; API contract tests per Appendix C; security
tests for RBAC/masking/injection; performance checks on demo hardware; UAT via the judge demo script.
Entry criteria: schema + API frozen. Exit criteria: all High-priority cases pass, no open severity-1 defects,
flagship demo rehearsed twice.

 ID      Module        Scenario                          Steps / input            Expected result                         Priority

 TC-     Auth          Valid login per role              Login as investigator    Routed to investigator dashboard        High
 01

 TC-     Auth          Wrong password                    3 failed logins          Error shown, no session, audit          High
 02                                                                               entry

 TC-     Security      Bank officer opens other          Direct URL/API call      403 FORBIDDEN_ROLE                      High
 03                    bank case

 TC-     Security      Auditor tries to ack alert        POST ack as auditor      403; audit log unchanged except         High
 04                                                                               attempt

 TC-     CSV           Valid complaints.csv (16          Upload Appendix F        16 imported, summary shown              High
 05      upload        rows)                             file

 TC-     CSV           Row with negative                 Upload edited CSV        Row rejected with field error; rest     High
 06      upload        amount                                                     imported

 TC-     CSV           Missing required column           Remove category          Whole file rejected, clear              High
 07      upload                                          column                   message

 TC-     CSV           Duplicate complaint id            Upload same file         Duplicates skipped with warning         Medium
 08      upload                                          twice

 TC-     CSV           File over 10 MB                   Upload large CSV         Rejected with size message              Medium
 09      upload

 TC-     CSV           Formula injection cell            Upload crafted row       Value sanitised on import/export        High
 10      upload        (=cmd)

 TC-     ML unit       Rapid layering trail scores       Flagship CMP-2026-       Top risk ≥ 85 with                      High
 11                    high                              0001 trail               RAPID_LAYERING reason

 TC-     ML unit       Slow single-hop trail             Benign synthetic trail   Top risk < 40, no critical alert        High
 12                    scores low

 TC-     ML unit       Reason codes always               Score 20 random          Every item has 1-4 valid reason         High
 13                    present                           cases                    codes







Appendix E · Test cases (2 of 3)
 ID      Module        Scenario                  Steps / input            Expected result                          Priority

 TC-     ML eval       Hold-out metrics          Run evaluate.py          Precision@3, lead time printed; no       High
 14                    computed                                           train leakage fields

 TC-     API           Run prediction            POST /predictions/run    200 with ranked items + model            High
 15                                              valid id                 version

 TC-     API           Predict unknown           POST with bad id         404 with error object                    Medium
 16                    complaint

 TC-     API           Re-score creates          Run prediction twice     v1 preserved, v2 created                 High
 17                    version 2

 TC-     Heatmap       Filter by category +      Apply UPI + last 24h     Cells/markers update; counts match       Medium
 18      UI            time                                               list

 TC-     Heatmap       Risk badge text label     Open prediction detail   Badge shows CRITICAL 92 (not             Medium
 19      UI                                                               colour only)

 TC-     Alerts        Critical prediction       Score flagship case      Investigator + bank alerts created       High
 20                    fires alerts

 TC-     Alerts        Acknowledge flow          Bank officer acks hold   Status ACKNOWLEDGED, ack_at              High
 21                                                                       set, audit entry

 TC-     Alerts        Close with outcome        Close as                 Feedback label stored for retraining     High
 22                                              FUNDS_HELD

 TC-     Bank view     Masking                   Open bank view           Accounts show XXXX4521 format            High
 23                                                                       only

 TC-     Case view     Trail graph order         Open CMP-2026-0001       Hops in time order with                  Medium
 24                                                                       amounts/dwell

 TC-     Reports       Evidence export           Export case PDF          SHA-256 printed; recompute               High
 25                    hash                                               matches

 TC-     Audit         Export is audited         Export then open audit   Entry with user, case, timestamp         High
 26                                              log







Appendix E · Test cases (3 of 3)
 ID      Module         Scenario            Steps / input                             Expected result           Priority

 TC-      Admin         Threshold           Set critical ≥ 85                         New predictions use       Medium
 27                     change                                                        new threshold

 TC-      Admin         ATM registry        Upload atm_locations.csv                  ATMs appear on            Medium
 28                     import                                                        heatmap

 TC-      Performance   Score latency       Time 50 prediction runs                   Median under 5 s on       Medium
 29                                                                                   demo hardware

 TC-      Performance   Heatmap 500         Load full ATM set                         Map interactive, no       Medium
 30                     markers                                                       freeze

 TC-      UI            Indian money        Dashboard funds at risk                   Shows ₹1,85,000           Low
 31                     format                                                        style grouping

 TC-      UI            Empty state         Filter with no results                    Friendly empty            Low
 32                                                                                   message, no crash

 TC-      UI            Synthetic banner    Any data screen in demo                   'Synthetic demo           High
 33                                                                                   data' banner visible

 TC-      Security      SQL injection       Search with ' OR 1=1 --                   No data leak; treated     High
 34                     attempt                                                       as literal text

 TC-      Security      Session timeout     Idle past timeout, click                  Redirected to login       Medium
 35

 TC-      UAT           Full judge flow     Upload→predict→heatmap→alert→ack→export   Completes without         High
 36                                                                                   error in demo script
                                                                                      order

 TC-      UAT           Officer             New user reads prediction screen          Can state                 Medium
 37                     comprehension                                                 where/when/why in
                                                                                      30 seconds

 TC-      Regression    Feedback retrain    Add feedback, run train.py                Training completes;       Medium
 38                     dry-run                                                       metrics versioned



      How to record results
      Copy this table into tests/test-cases.md with extra columns: Actual result, Pass/Fail, Tester, Date,
      Build/model version. Never mark a case passed without running it on the build being demoed.
```
