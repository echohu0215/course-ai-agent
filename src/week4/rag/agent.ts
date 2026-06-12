import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import { llm } from "../../llm";
import { retrieverTool } from "./retriever";

// 短期记忆
const momery = new MemorySaver();

export const agent = createAgent({
  model: llm,
  tools: [retrieverTool],
  checkpointer: momery,
  systemPrompt: `
你是企业知识库助手。

回答规则:

1. 优先使用知识库

2. 禁止编造

3. 输出来源

格式:

答案:
xxx

来源:
xxx
`,
});
