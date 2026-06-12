// 第1周
import { startLLM } from "../llm";
import { startStreamingLLM } from "./streaming";
import { startLLMWithTools } from "./agent-with-tools";
import { chatWithAgent } from "./agent-executor";

console.log("-------------------");
console.log("我是你最贴心的小助手~");
console.log("-------------------");
console.log("\n");
// 基础问答
// startLLM().catch((err) => console.error(err));

// 流式输出
// startStreamingLLM().catch((err) => console.error(err));
// 基础工具调用
// startLLMWithTools().catch((err) => console.error(err));

// 大模型绑定工具后再调用大模型
// chatWithAgent("帮我计算 123 加上 456 等于多少").catch((err) => console.error(err));

// 直接创建agent+添加第二个工具
const main = async () => {
  await chatWithAgent("北京今天天气怎么样？");
  await chatWithAgent("100 减去 37 等于多少？");
};
main().catch((err) => console.error(err));