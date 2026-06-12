import { ChatOpenAI } from "@langchain/openai";
import "dotenv/config";

// 创建llm实例
export const llm = new ChatOpenAI({
  model: "deepseek-chat",
  temperature: 0.7,
  apiKey: process.env.DEEPSEEK_API_KEY,
  configuration: {
    baseURL: "https://api.deepseek.com/v1", // Deepseek API 地址
    timeout: 30000,
    maxRetries: 3,
  },
});


// 测试模型
export const startLLM = async () => {
  const messages = "你好，请用一句话介绍一下自己";
  const res = await llm.invoke(messages);
  console.log(res.content);
};
