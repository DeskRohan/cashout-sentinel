# Appendix C API Specification

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix C · API specification (examples)
POST /api/predictions/run

  Request:
  {"complaint_id":"CMP-2026-0001","radius_km":8}
  Response 200:
  {"prediction_id":"PRD-9001","version":1,
   "model_version":"xgb-v1.0","data_mode":"synthetic",
   "items":[{"rank":1,"atm_id":"ATM-BLR-014",
     "risk_score":92,"band":"CRITICAL",
     "window":["2026-12-28T21:40+05:30",
                "2026-12-28T22:05+05:30"],
     "amount_band_inr":[120000,185000],
     "reasons":["RAPID_LAYERING","REPEAT_HOTSPOT",
                 "NIGHT_HOURS","NEW_MULE_ACCOUNTS"]}]}



POST /api/complaints/upload (multipart CSV)

  Response 200:
  {"file":"complaints.csv","rows_total":16,
   "rows_imported":15,"rows_rejected":1,
   "errors":[{"row":7,"field":"amount_inr",
     "message":"must be a positive number"}]}



POST /api/alerts/{id}/ack

  Request: {"note":"Team dispatched to ATM-BLR-014"}
  Response 200:
  {"alert_id":"ALR-501","status":"ACKNOWLEDGED",
   "ack_by":"inv.blr01","ack_at":"2026-12-28T21:31+05:30"}



Errors use {"error":{"code":"FORBIDDEN_ROLE","message":"..."}} with HTTP 400/401/403/404/422. All timestamps ISO-8601
with +05:30 offset.
```
