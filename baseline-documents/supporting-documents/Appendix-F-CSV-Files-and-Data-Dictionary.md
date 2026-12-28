# Appendix F CSV Files and Data Dictionary

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix F · CSV files — data dictionary

   All rows in Appendix F are SYNTHETIC
   Invented for demo, with planted patterns: rapid mule layering (CMP-2026-0001), fan-in ring, night
   withdrawals, and a repeat hotspot around ATM-BLR-014 / ATM-BLR-015 in Bengaluru. Account
   numbers are masked. Copy each monospace block into the named file under data/sample/.


 File                  One row =                           Key columns

 complaints.csv        One cybercrime complaint            complaint_id, category, amount_inr, channel, fraud_at,
                                                           reported_at, city, status

 transactions.csv      One money hop in a trail            txn_id, complaint_id, from_acct, to_acct, amount_inr, channel,
                                                           txn_at, hop

 atm_locations.csv     One ATM/AEPS terminal               atm_id, bank, name, city, lat, lng, is_24x7, type

 withdrawals.csv       One historical cash-out (training   wd_id, complaint_id, atm_id, amount_inr, withdrawn_at,
                       label)                              confirmed

 alerts.csv            One alert sent to a role            alert_id, complaint_id, atm_id, severity, target_role, status,
                                                           created_at


Conventions: UTF-8, comma-separated, header row, timestamps YYYY-MM-DD HH:MM IST, amounts in
whole rupees, booleans as TRUE/FALSE. City set is intentionally small (Bengaluru-heavy) so hotspot
patterns are visible in demo.







Appendix F · complaints.csv (synthetic)
  complaint_id,category,amount_inr,channel,fraud_at,reported_at,city,status
  CMP-2026-0001,UPI_FRAUD,185000,UPI,2026-12-28 21:02,2026-12-28 21:20,Bengaluru,OPEN
  CMP-2026-0002,KYC_PHISHING,45000,UPI,2026-12-28 10:14,2026-12-28 13:40,Bengaluru,OPEN
  CMP-2026-0003,INVESTMENT_SCAM,320000,IMPS,2026-12-27 19:45,2026-12-28 09:05,Bengaluru,OPEN
  CMP-2026-0004,JOB_FRAUD,28000,UPI,2026-12-27 15:22,2026-12-27 18:10,Mysuru,OPEN
  CMP-2026-0005,UPI_FRAUD,96000,UPI,2026-12-27 23:38,2026-12-28 07:15,Bengaluru,OPEN
  CMP-2026-0006,SIM_SWAP,150000,IMPS,2026-12-26 02:11,2026-12-26 11:30,Hubballi,CLOSED
  CMP-2026-0007,KYC_PHISHING,12000,UPI,2026-12-26 12:05,2026-12-26 12:50,Bengaluru,OPEN
  CMP-2026-0008,LOAN_APP_FRAUD,67000,AEPS,2026-12-25 20:31,2026-12-26 10:02,Mangaluru,OPEN
  CMP-2026-0009,UPI_FRAUD,210000,UPI,2026-12-25 22:47,2026-12-26 08:44,Bengaluru,OPEN
  CMP-2026-0010,INVESTMENT_SCAM,540000,IMPS,2026-12-24 16:19,2026-12-27 09:12,Bengaluru,OPEN
  CMP-2026-0011,JOB_FRAUD,19500,UPI,2026-12-24 11:03,2026-12-24 15:26,Mysuru,CLOSED
  CMP-2026-0012,UPI_FRAUD,78000,UPI,2026-12-23 01:26,2026-12-23 09:37,Bengaluru,OPEN
  CMP-2026-0013,KYC_PHISHING,33500,UPI,2026-12-23 14:58,2026-12-23 17:21,Hubballi,OPEN
  CMP-2026-0014,SIM_SWAP,265000,IMPS,2026-12-22 03:44,2026-12-22 12:08,Bengaluru,OPEN
  CMP-2026-0015,UPI_FRAUD,52000,UPI,2026-12-22 21:16,2026-12-23 08:02,Mangaluru,OPEN
  CMP-2026-0016,LOAN_APP_FRAUD,41000,AEPS,2026-12-21 19:29,2026-12-22 10:47,Bengaluru,CLOSED



Planted pattern: several Bengaluru night-time UPI cases (0001, 0005, 0009, 0012) feed the repeat-hotspot story.







Appendix F · transactions.csv (synthetic)
  txn_id,complaint_id,from_acct,to_acct,amount_inr,channel,txn_at,hop
  TXN-1001,CMP-2026-0001,XXXX7781,XXXX4521,185000,UPI,2026-12-28 21:02,1
  TXN-1002,CMP-2026-0001,XXXX4521,XXXX9034,182000,UPI,2026-12-28 21:11,2
  TXN-1003,CMP-2026-0001,XXXX9034,XXXX2210,178500,IMPS,2026-12-28 21:24,3
  TXN-1004,CMP-2026-0001,XXXX2210,XXXX6657,175000,UPI,2026-12-28 21:40,4
  TXN-1005,CMP-2026-0002,XXXX3312,XXXX4521,45000,UPI,2026-12-28 10:14,1
  TXN-1006,CMP-2026-0002,XXXX4521,XXXX1188,44000,UPI,2026-12-28 10:31,2
  TXN-1007,CMP-2026-0003,XXXX9902,XXXX2210,320000,IMPS,2026-12-27 19:45,1
  TXN-1008,CMP-2026-0003,XXXX2210,XXXX6657,315000,IMPS,2026-12-27 20:02,2
  TXN-1009,CMP-2026-0005,XXXX5540,XXXX9034,96000,UPI,2026-12-27 23:38,1
  TXN-1010,CMP-2026-0005,XXXX9034,XXXX6657,94500,UPI,2026-12-27 23:52,2
  TXN-1011,CMP-2026-0009,XXXX7719,XXXX4521,210000,UPI,2026-12-25 22:47,1
  TXN-1012,CMP-2026-0009,XXXX4521,XXXX9034,206000,UPI,2026-12-25 23:05,2
  TXN-1013,CMP-2026-0009,XXXX9034,XXXX6657,202000,IMPS,2026-12-25 23:21,3
  TXN-1014,CMP-2026-0012,XXXX2084,XXXX2210,78000,UPI,2026-12-23 01:26,1
  TXN-1015,CMP-2026-0012,XXXX2210,XXXX6657,76500,UPI,2026-12-23 01:41,2
  TXN-1016,CMP-2026-0014,XXXX6630,XXXX4521,265000,IMPS,2026-12-22 03:44,1
  TXN-1017,CMP-2026-0014,XXXX4521,XXXX6657,260000,IMPS,2026-12-22 04:03,2
  TXN-1018,CMP-2026-0007,XXXX1197,XXXX1188,12000,UPI,2026-12-26 12:05,1



Planted patterns: mule XXXX6657 is the repeated last hop (fan-in ring); flagship case layers 4 hops in 38 minutes with small
amount decay — classic rapid layering.







Appendix F · atm_locations.csv (synthetic)
  atm_id,bank,name,city,lat,lng,is_24x7,type
  ATM-BLR-001,BankA,MG Road,Bengaluru,12.9756,77.6068,TRUE,ATM
  ATM-BLR-002,BankB,Indiranagar 100ft,Bengaluru,12.9784,77.6408,TRUE,ATM
  ATM-BLR-003,BankA,Koramangala 5th,Bengaluru,12.9352,77.6245,TRUE,ATM
  ATM-BLR-004,BankC,Whitefield Main,Bengaluru,12.9698,77.7500,FALSE,ATM
  ATM-BLR-005,BankB,Electronic City,Bengaluru,12.8452,77.6602,TRUE,ATM
  ATM-BLR-006,BankA,Yeshwanthpur,Bengaluru,13.0285,77.5400,TRUE,ATM
  ATM-BLR-007,BankC,HSR Layout 27th,Bengaluru,12.9116,77.6410,FALSE,ATM
  ATM-BLR-008,BankB,Majestic,Bengaluru,12.9770,77.5720,TRUE,ATM
  ATM-BLR-009,BankA,JP Nagar 6th,Bengaluru,12.9070,77.5850,TRUE,ATM
  ATM-BLR-010,BankC,Hebbal,Bengaluru,13.0450,77.5920,TRUE,ATM
  ATM-BLR-011,BankB,Marathahalli,Bengaluru,12.9590,77.6970,FALSE,ATM
  ATM-BLR-012,BankA,Peenya,Bengaluru,13.0300,77.5200,TRUE,AEPS
  ATM-BLR-013,BankC,Banashankari,Bengaluru,12.9150,77.5730,TRUE,ATM
  ATM-BLR-014,BankB,Kalasipalya,Bengaluru,12.9620,77.5740,TRUE,ATM
  ATM-BLR-015,BankA,KR Market,Bengaluru,12.9650,77.5770,TRUE,AEPS
  ATM-MYS-001,BankA,Devaraja Market,Mysuru,12.3100,76.6550,TRUE,ATM
  ATM-HUB-001,BankC,Hubballi Station,Hubballi,15.3500,75.1400,TRUE,ATM
  ATM-MLR-001,BankB,Mangaluru Central,Mangaluru,12.8700,74.8420,FALSE,ATM



ATM-BLR-014/015 (Kalasipalya / KR Market) form the planted repeat hotspot. Coordinates are approximate public-area locations
for demo mapping only.







Appendix F · withdrawals.csv (synthetic)
  wd_id,complaint_id,atm_id,amount_inr,withdrawn_at,confirmed
  WD-501,CMP-2026-0005,ATM-BLR-014,90000,2026-12-28 00:18,TRUE
  WD-502,CMP-2026-0009,ATM-BLR-014,150000,2026-12-25 23:58,TRUE
  WD-503,CMP-2026-0009,ATM-BLR-015,50000,2026-12-26 00:07,TRUE
  WD-504,CMP-2026-0012,ATM-BLR-014,72000,2026-12-23 02:05,TRUE
  WD-505,CMP-2026-0014,ATM-BLR-015,200000,2026-12-22 04:40,TRUE
  WD-506,CMP-2026-0006,ATM-HUB-001,140000,2026-12-26 03:02,TRUE
  WD-507,CMP-2026-0011,ATM-MYS-001,18000,2026-12-24 12:20,TRUE
  WD-508,CMP-2026-0016,ATM-BLR-003,38000,2026-12-21 20:44,TRUE
  WD-509,CMP-2026-0002,ATM-BLR-008,40000,2026-12-28 11:15,FALSE
  WD-510,CMP-2026-0007,ATM-BLR-001,11000,2026-12-26 13:40,FALSE
  WD-511,CMP-2026-0004,ATM-MYS-001,25000,2026-12-27 16:30,TRUE
  WD-512,CMP-2026-0008,ATM-MLR-001,60000,2026-12-25 21:25,TRUE
  WD-513,CMP-2026-0010,ATM-BLR-002,300000,2026-12-24 18:10,FALSE
  WD-514,CMP-2026-0013,ATM-HUB-001,30000,2026-12-23 16:05,TRUE
  WD-515,CMP-2026-0015,ATM-MLR-001,48000,2026-12-22 22:30,TRUE
  WD-516,CMP-2026-0003,ATM-BLR-014,250000,2026-12-27 20:51,TRUE



Training labels: confirmed=TRUE rows teach the model the Kalasipalya/KR Market night hotspot. Flagship CMP-2026-0001
deliberately has no withdrawal row — it is the live prediction case.







Appendix F · alerts.csv (synthetic)
  alert_id,complaint_id,atm_id,severity,target_role,status,created_at
  ALR-501,CMP-2026-0001,ATM-BLR-014,CRITICAL,INVESTIGATOR,SENT,2026-12-28 21:41
  ALR-502,CMP-2026-0001,ATM-BLR-014,CRITICAL,BANK_OFFICER,SENT,2026-12-28 21:41
  ALR-503,CMP-2026-0003,ATM-BLR-014,HIGH,INVESTIGATOR,ACKNOWLEDGED,2026-12-27 20:10
  ALR-504,CMP-2026-0005,ATM-BLR-015,CRITICAL,INVESTIGATOR,CLOSED,2026-12-27 23:55
  ALR-505,CMP-2026-0005,ATM-BLR-015,HIGH,BANK_OFFICER,CLOSED,2026-12-27 23:55
  ALR-506,CMP-2026-0009,ATM-BLR-014,CRITICAL,LEA_SUPERVISOR,CLOSED,2026-12-25 23:24
  ALR-507,CMP-2026-0012,ATM-BLR-014,HIGH,INVESTIGATOR,CLOSED,2026-12-23 01:45
  ALR-508,CMP-2026-0014,ATM-BLR-015,CRITICAL,BANK_OFFICER,CLOSED,2026-12-22 04:06
  ALR-509,CMP-2026-0002,ATM-BLR-008,MEDIUM,INVESTIGATOR,ACKNOWLEDGED,2026-12-28 10:35
  ALR-510,CMP-2026-0010,ATM-BLR-002,HIGH,LEA_SUPERVISOR,SENT,2026-12-24 16:40
  ALR-511,CMP-2026-0006,ATM-HUB-001,HIGH,INVESTIGATOR,CLOSED,2026-12-26 02:30
  ALR-512,CMP-2026-0008,ATM-MLR-001,MEDIUM,BANK_OFFICER,ACKNOWLEDGED,2026-12-25 20:50
  ALR-513,CMP-2026-0013,ATM-HUB-001,MEDIUM,INVESTIGATOR,CLOSED,2026-12-23 15:20
  ALR-514,CMP-2026-0015,ATM-MLR-001,MEDIUM,INVESTIGATOR,CLOSED,2026-12-22 21:40
  ALR-515,CMP-2026-0004,ATM-MYS-001,LOW,INVESTIGATOR,CLOSED,2026-12-27 15:45
  ALR-516,CMP-2026-0007,ATM-BLR-001,LOW,INVESTIGATOR,CLOSED,2026-12-26 12:20



Dual-track pattern: critical cases generate paired investigator + bank alerts (ALR-501/502, 504/505).
```
