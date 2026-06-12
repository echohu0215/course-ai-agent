// embeddings/embedding.ts
import { OpenAIEmbeddings } from "@langchain/openai";
import "dotenv/config";

export const embedding = new OpenAIEmbeddings({
  apiKey: process.env.ALIBABA_TONGYI_API_KEY,

  model: "text-embedding-v4",

  batchSize: 10,

  configuration: {
    baseURL:
      "https://dashscope.aliyuncs.com/compatible-mode/v1",
  },
});