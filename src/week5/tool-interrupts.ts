import {
  Command,
  MemorySaver,
  START,
  END,
  StateGraph,
  StateSchema,
  MessagesValue,
  INTERRUPT,
  isInterrupted,
  ReducedValue,
  ConditionalEdgeRouter
} from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { llm } from "../llm";
import { sendEmailTool } from "../tools/sendEmail";
import { HumanMessage, AIMessage, ToolMessage } from "@langchain/core/messages";
import { z } from "zod";

const State = new StateSchema({
  messages: MessagesValue,
  llmCalls: new ReducedValue(z.number().default(0), {
    reducer: (x, y) => x + y,
  }),
});

// 定义工具和模型
const toolsByName = {
  [sendEmailTool.name]: sendEmailTool,
};
const tools = Object.values(toolsByName);
const modelWithTools = llm.bindTools(tools);

const agent: typeof State.Node = async (state) => {
  const response = await modelWithTools.invoke(state.messages);
  return {
    messages: [response],
  };
};

const toolNode: typeof State.Node = async (state) => {
  const lastMessage = state.messages.at(-1);

  if (lastMessage == null || !AIMessage.isInstance(lastMessage)) {
    return { messages: [] };
  }

  const result: ToolMessage[] = [];
  for (const toolCall of lastMessage.tool_calls ?? []) {
    // 添加类型检查和存在性验证
    if (toolCall.name in toolsByName) {
      const tool = toolsByName[toolCall.name as keyof typeof toolsByName];
      const observation = await tool.invoke(toolCall);
      result.push(observation);
    } else {
      console.warn(`Unknown tool: ${toolCall.name}`);
    }
  }
  return { messages: result };
};

const shouldContinue: ConditionalEdgeRouter<typeof State> = (state) => {
  const lastMessage = state.messages.at(-1);

  //   在访问 tool_calls 之前，请先检查其是否为 AIMessage。
  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return END;
  }
  //   如果大语言模型调用工具，则执行相应操作。
  if (lastMessage.tool_calls?.length) {
    return "toolNode";
  }

  return END;
};

const graph = new StateGraph(State)
  .addNode("agent", agent)
  .addNode("toolNode", toolNode) // 2. 添加 tools 节点
  .addEdge(START, "agent")
  .addConditionalEdges("agent", shouldContinue, ["toolNode", END])
  .addEdge("toolNode", "agent") // 4. 工具执行后回到 agent
  .compile({ checkpointer: new MemorySaver() });

const main = async () => {
  const config = { configurable: { thread_id: "email-workflow" } };
  const userInput = {
    messages: [
      new HumanMessage("给 alice@example.com 发送一封关于会议的电子邮件"),
    ],
  };

  const initial = await graph.invoke(userInput, config);

  if(isInterrupted(initial)) {
    console.log('🎦中断', initial[INTERRUPT][0]?.value);
  }

  const resumed = await graph.invoke(
    new Command({
      resume: {
        action: "approve",
        subject: "更新主题",
      },
    }),
    config,
  );
  //   通过 send_email 返回的工具结果
  console.log('🚀结果：',resumed.messages.at(-1)?.content);
};

main();
