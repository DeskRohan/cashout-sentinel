import { z } from "zod";

// One shared schema per import entity. Template downloads and CSV validation
// both use these definitions, so headers can never drift from validation.
const isoDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/, "Use YYYY-MM-DDTHH:MM:SSZ");
const positiveAmount = z.coerce.number().positive("Amount must be > 0");

export const complaintSchema = z.object({
  complaintId: z.string().min(1), reportedAt: isoDateTime, crimeType: z.string().min(1),
  amount: positiveAmount, victimCity: z.string().min(1), victimState: z.string().min(1),
  status: z.enum(["open", "under_review", "closed"]).default("open"),
});
export const transactionSchema = z.object({
  txnId: z.string().min(1), complaintId: z.string().optional().default(""),
  fromAccount: z.string().min(4), toAccount: z.string().min(4), amount: positiveAmount,
  channel: z.string().min(1), txnAt: isoDateTime, city: z.string().min(1),
});
export const atmLocationSchema = z.object({
  atmId: z.string().min(1), bank: z.string().min(1), city: z.string().min(1),
  state: z.string().min(1), latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});
export const withdrawalSchema = z.object({
  withdrawalId: z.string().min(1), atmId: z.string().min(1), account: z.string().min(4),
  amount: positiveAmount, withdrawnAt: isoDateTime, linkedComplaintId: z.string().optional().default(""),
});

export const CSV_TEMPLATES = {
  complaints: ["complaintId","reportedAt","crimeType","amount","victimCity","victimState","status"],
  transactions: ["txnId","complaintId","fromAccount","toAccount","amount","channel","txnAt","city"],
  atmLocations: ["atmId","bank","city","state","latitude","longitude"],
  withdrawals: ["withdrawalId","atmId","account","amount","withdrawnAt","linkedComplaintId"],
} as const;

export function maskAccount(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length <= 4 ? "****" : `****${digits.slice(-4)}`;
}
