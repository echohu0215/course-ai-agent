import { llm } from "../../llm.js";
import { z } from "zod";

// 定义情感分析结果结构
const SentimentSchema = z.object({
  sentiment: z.enum(["positive", "negative", "neutral"]),
  confidence: z.number().min(0).max(1),
  keywords: z.array(z.string()),
});

type SentimentResult = z.infer<typeof SentimentSchema>;

// 单次分析
const analyzeSentimentSingle = async (
  text: string,
  temperature: number,
): Promise<SentimentResult | null> => {
  const prompt = `
  分析以下文本的情感，只返回JSON格式。

  文本：${text}

  返回格式：
  {
    "sentiment": "positive/negative/neutral",
    "confidence": 0.8,
    "keywords": ["关键词1", "关键词2"]
  }
  `;
  //   临时创建一个带特定temperature的模型实例
  const tempLLM = llm.withConfig({
    tags: ["sentiment-analysis"],
    metadata: { temperature },
  });
  const response = await tempLLM.invoke(prompt);
  const content = response.content.toString();

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  const result = SentimentSchema.safeParse(JSON.parse(jsonMatch[0]));
  return result.success ? result.data : null;
};

// 自我一致性：多次采样 + 投票
export const selfConsistentSentiment = async (
  text: string,
  sampleCount: number = 5,
) => {
  console.log(`🔍 正在进行 ${sampleCount} 次采样分析...`);
  // 并行调用多次（不同的 temperature 增加多样性）
  const temperatures = [0, 0.3, 0.5, 0.7, 0.9];
  const promises = temperatures
    .slice(0, sampleCount)
    .map((temp) => analyzeSentimentSingle(text, temp));

  const results = await Promise.all(promises);
  const validResults = results.filter(
    (result) => result !== null,
  ) as SentimentResult[];
  console.log(`📊 有效采样: ${validResults.length}/${sampleCount}`);

  if (validResults.length === 0) return null;

  // 投票统计
  const votes: Record<string, number> = {};
  const confidences: Record<string, number[]> = {};

  for (const r of validResults) {
    votes[r.sentiment] = (votes[r.sentiment] || 0) + 1;
    if (!confidences[r.sentiment]) {
        confidences[r.sentiment] = [];
    } else {
        confidences[r.sentiment].push(r.confidence);
    }
  }

  console.log(confidences)

  // 找出获胜情感
  const winner = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  const avgConfidence =
    confidences[winner].reduce((a, b) => a + b, 0) / confidences[winner].length;

  // 收集所有关键词(取高频词)
  const allKeywords = validResults.flatMap((r) => r.keywords);
  const keywordFreq: Record<string, number> = {};

  for (const keyword of allKeywords) {
    keywordFreq[keyword] = (keywordFreq[keyword] || 0) + 1;
  }

  const topKeywords = Object.entries(keywordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map((kv) => kv[0]);

  const finalResult = {
    sentiment: winner as "positive" | "negative" | "neutral",
    confidence: avgConfidence,
    keywords: topKeywords,
    voteCount: votes,
  };
  console.log("📊 投票统计:", votes);
  console.log("✅ 最终结果:", finalResult);

  return finalResult;
};
