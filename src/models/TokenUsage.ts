import mongoose, { Schema, Document } from 'mongoose';

export interface ITokenUsage extends Document {
  userId: string;
  provider: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  createdAt: Date;
}

const TokenUsageSchema = new Schema<ITokenUsage>({
  userId: { type: String, required: true, index: true },
  provider: { type: String, required: true },
  promptTokens: { type: Number, required: true },
  completionTokens: { type: Number, required: true },
  totalTokens: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

TokenUsageSchema.index({ userId: 1, createdAt: -1 });

export const TokenUsage = mongoose.model<ITokenUsage>('TokenUsage', TokenUsageSchema);
