import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import { llm } from "../llm";

// 创建内存检查点存储器
const checkpointer = new MemorySaver();

// 创建智能体，传入checkpointer
const agent: any = createAgent({
  model: llm, // 使用 LLM
  tools: [],
  checkpointer, // 启用持久化
});

// 指定thread_id来标识会话
const config = { configurable: { thread_id: crypto.randomUUID() } };

const chat = async (input: string) => {
  const result = await agent.invoke(
    {
      messages: [{ role: "user", content: input }],
    },
    config,
  );
  console.log("智能体回复:", result.messages.at(-1)?.content);
  console.log("智能体消息总数:", result.messages.length);
};

const main = async () => {
  // 第一轮对话
  await chat("你好，我叫 Echo");

  // 第二轮对话
  await chat("我叫什么？");
};

main();