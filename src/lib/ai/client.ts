import { createDeepSeek } from "@ai-sdk/deepseek";

if (!process.env.DEEPSEEK_API_KEY) {
  throw new Error("DEEPSEEK_API_KEY environment variable is not set");
}

export const deepseek = createDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
});

// Model used throughout the app — non-thinking mode as per tutor V3
export const DEEPSEEK_MODEL = "deepseek-chat" as const;
