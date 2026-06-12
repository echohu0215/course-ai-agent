import { createAgent } from "langchain";
import { weatherTool } from "../tools/weather";
import { MemorySaver } from "@langchain/langgraph";
import { llm } from "../llm";

// 创建内存检查点存储器
const checkpointer = new MemorySaver();

// 创建智能体，传入checkpointer
const agent: any = createAgent({
  model: llm, // 使用 LLM
  tools: [weatherTool],
  systemPrompt: "你是一个天气助手，用中文回答。",
  checkpointer, // 启用持久化
});

// 第一轮对话：指定thread_id来标识会话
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

// 查看快照和历史
const getFinalState = async () => {
  const finalState: any = await agent.getState(config);
  console.log("当前快照元数据:", finalState?.metadata);
  console.log("当前对话消息数:", finalState?.values.messages?.length);
};

const getHistory = async () => {
  // 遍历该线程的所有历史快照（实现"时间旅行"调试）
  for await (const snapshot of agent.getStateHistory(config)) {
    console.log("快照创建时间:", snapshot.createdAt);
    console.log("消息数:", snapshot.values.messages?.length);
  }
};

const main = async () => {
  // 第一轮对话
  await chat("我叫小明，杭州今天天气怎么样？");

  // 第二轮对话
  await chat("我叫什么？");

  getFinalState();
  getHistory();
};
main();
