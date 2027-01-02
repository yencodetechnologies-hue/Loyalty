import mongoose, { Schema } from "mongoose";

interface IInvoiceCounter {
  _id: string;
  sequence: number;
}

const schema = new Schema<IInvoiceCounter>({
  _id: { type: String, required: true },
  sequence: { type: Number, required: true, default: 0 },
});

export const InvoiceCounter = mongoose.model<IInvoiceCounter>("InvoiceCounter", schema);
