import type { Timestamp } from "firebase/firestore";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const istFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatINR(amount: number | null | undefined): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "—";
  return inrFormatter.format(amount);
}

export function formatIST(
  value: Timestamp | Date | string | null | undefined
): string {
  if (!value) return "—";
  let date: Date;
  if (typeof value === "string") {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === "object" && "toDate" in value) {
    date = value.toDate();
  } else {
    return "—";
  }
  if (Number.isNaN(date.getTime())) return "—";
  return `${istFormatter.format(date)} IST`;
}
