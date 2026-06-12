import {
  StateSchema,
  StateGraph,
  MessagesValue,
  type GraphNode,
  START,
  END,
  MemorySaver,
} from "@langchain/langgraph";
import { z } from "zod";
import { llm } from "../llm";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const State = new StateSchema({
  messages: MessagesValue,
  threadId: z.string(),
});

// llm节点
const chatNode: GraphNode<typeof State> = async (state) => {
  const lastMessage = state.messages.at(-1);

  if (!lastMessage) {
    return { messages: [new HumanMessage("我没有收到任何消息")] };
  }

  try {
    const response = await llm.invoke([
      new SystemMessage(
        "你是一个有帮助的AI助手，能够根据对话历史回答用户问题。",
      ),
      ...state.messages, // 包含完整的对话历史
    ]);

    console.log(`[用户id: ${state.threadId}] 收到: ${lastMessage.content}`);
    return { messages: [response] };
  } catch (error) {
    console.error("模型调用失败:", error);
    return {
      messages: [
        new HumanMessage(
          `抱歉，我现在无法回答这个问题: ${lastMessage.content}`,
        ),
      ],
    };
  }
};

const checkpointer = new MemorySaver();

const agent = new StateGraph(State)
  .addNode("chat", chatNode)
  .addEdge(START, "chat")
  .addEdge("chat", END)
  .compile({ checkpointer });

// 多轮对话：使用相同的 thread_id 恢复状态
const multiTurnChat = async (threadId: string, input: string) => {
  const config = { configurable: { thread_id: threadId } };

  const result = await agent.invoke(
    {
      messages: [new HumanMessage(input)],
      threadId,
    },
    config,
  );
  console.log(`回复: ${result.messages.at(-1)?.content}`);
  return result;
};

const main = async () => {
  const threadId = "user_123";
  const threadId2 = "user_456";
  await multiTurnChat(threadId, "你好, 我是小明");
  await multiTurnChat(threadId, "我叫什么名字？");
  await multiTurnChat(threadId2, "你好, 我是小宏");
  await multiTurnChat(threadId2, "我叫什么名字？");
  await multiTurnChat(threadId, "我叫什么名字？");
};

main();
