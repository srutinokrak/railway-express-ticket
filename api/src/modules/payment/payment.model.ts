    
import { ObjectId, Long } from "mongodb";
import { db } from "../../config/db.ts";

export type PaymentProvider = "SSLCOMMERZ";

export type PaymentTransactionStatus = "SUCCEEDED";

export interface Money {
  amountMinor: Long;
  currency: "BDT";
}

export interface Payment {
  _id: ObjectId;
  bookingId: ObjectId;
  provider: PaymentProvider;
  providerTransactionId: string;
  providerValidationId?: string | null;
  status: PaymentTransactionStatus;
  amount: Money;
  receivedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const paymentCollection = db .collection<Payment>('payments');