import { llm } from "../../llm";
import { z } from "zod";
import { StructuredOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";

const Movie = z.object({
  title: z.string().describe("电影名字"),
  year: z.number().describe("电影上映的年份"),
  director: z.string().describe("电影导演"),
  rating: z.number().describe("该电影的10分制评分"),
});

// 创建outputParser
const outputParser = StructuredOutputParser.fromZodSchema(Movie);

// 获取格式化指令（会自动生成给 LLM 的说明）
const formatInstructions = outputParser.getFormatInstructions();
console.log("📋 格式化指令:\n", formatInstructions);

// 创建 Prompt Template
const promptTemplate = PromptTemplate.fromTemplate(`
你是一个电影信息提取助手。

{format_instructions}

请从以下电影描述中提取信息：

电影描述：{description}

只返回 JSON，不要有其他内容。
`);

export const startLLMWithOutputParser = async (description: string) => {
  const prompt = await promptTemplate.format({
    format_instructions: formatInstructions,
    description,
  });
  console.log("📝 发送给 LLM 的提示:\n", prompt);
  // 调用 LLM
  const response = await llm.invoke(prompt);
  const content = response.content.toString();

  console.log("🤖 LLM 原始输出:\n", content);

  try {
    const parsed = await outputParser.parse(content);
    console.log("✅ 解析成功:", parsed);
    return parsed;
  } catch (e) {
    console.log("❌ 解析失败:", e);
    return null;
  }
};
