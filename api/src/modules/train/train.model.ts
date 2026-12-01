import { ObjectId } from "mongodb";

export interface Train {
  _id: ObjectId;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";

  fare: {
    amountMinor: number;
    currency: "BDT";
  };

  capacity: 100;
  confirmedCount: number;

  createdAt: Date;
  updatedAt: Date;
}