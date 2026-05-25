import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/ai-workflow',
  jwtSecret: process.env.JWT_SECRET || 'default-dev-secret-change-in-production',
  openai: { apiKey: process.env.OPENAI_API_KEY || '' },
  anthropic: { apiKey: process.env.ANTHROPIC_API_KEY || '' },
  gemini: { apiKey: process.env.GEMINI_API_KEY || '' },
  tokenLimits: { dailyTokensPerUser: 50000 },
};
