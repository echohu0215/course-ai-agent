// 第2周
import { testZod } from "./schemas/basic";
import { extractPersonInfo } from "./structured/json-extractor";
import { startLLMWithOutputParser } from "./structured/with-output-parser";
import { startLLMAgentOutputParsert } from "./structured/agent-output-parser";
import { extractRecipeWithFewShot } from './structured/few-shot';
import { selfConsistentSentiment } from "./structured/self-consistency";

console.log("-------------------");
console.log("我是你最贴心的小助手~");
console.log("-------------------");
console.log("\n");

// Zod Schema 定义
// testZod();

// 通过提示词引导 LLM 输出 JSON 格式
// async function main() {
//   const text = "我叫王小明，今年28岁，是一名软件工程师，目前在北京工作。";
//   await extractPersonInfo(text);
// }
// main().catch(console.error);

// 使用 LangChain 内置的 StructuredOutputParser
// startLLMWithOutputParser('请给我一份电影盗梦空间的详细信息').catch(console.error);

// 使用langchain内置的withStructuredOutput可自动处理结构化输出。
// startLLMAgentOutputParsert().catch(console.error);

// Few-shot Prompting（少样本学习）
// extractRecipeWithFewShot('蛋炒饭怎么做？需要米饭1碗，鸡蛋2个，火腿肠1根，葱花。先炒蛋，再炒饭，混合调味。').catch(console.error);

// 自我一致性提示（多次采样+投票）
const text = "这个产品太棒了！虽然价格有点贵，但质量真的没话说，客服态度也很好。下次还会再来。";
selfConsistentSentiment(text, 5);
