# Appendix H User Manual and Glossary

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix H · User manual outline + glossary
User manual per role
 Role               Manual sections

 Investigator        Login; upload CSVs; read validation report; run prediction; read reasons/window; ack/close alerts; record
                     feedback; export evidence

 Bank nodal          Login; view own-bank hold requests; acknowledge; mark held/released; escalation contact
 officer

 LEA supervisor      Heatmap filters; jurisdiction view; assign cases; review ack rates

 I4C admin           User/role management; ATM registry; thresholds; model metrics; cross-state reports

 Auditor             Audit search; export verification (hash check); read-only boundaries



Glossary
 Term                    Meaning

 AEPS                     Aadhaar Enabled Payment System — cash-out at micro-terminals

 CFCFRMS                  Citizen Financial Cyber Fraud Reporting and Management System

 DBSCAN                   Density-based clustering; finds hotspot clusters

 DPDP Act                 Digital Personal Data Protection Act, 2023 (India)

 Fan-in ring              Many mule accounts sending into one collector account

 GIS                      Geographic Information System — map-based analysis

 I4C                      Indian Cyber Crime Coordination Centre (MHA)

 Layering                 Moving stolen money through many accounts to hide origin

 Lead time                Minutes between alert and actual cash withdrawal

 LEA                      Law Enforcement Agency

 Mule account             Account used to receive/forward fraud money for a syndicate

 NCRP                     National Cybercrime Reporting Portal

 Precision@K              Share of top-K predictions that were real cash-out points

 Pre-egress               Before money exits the banking system as cash

 RBAC                     Role-Based Access Control



   Final note for Rohan
   Build Stage 1 first and demo the flagship case end-to-end. Keep every accuracy claim tied to the
   synthetic hold-out set, keep the synthetic banner on, and let the Stage-2 Spring Boot rebuild follow
   your internship learning. That honesty plus a working flow is what judges and interviewers reward.
```
