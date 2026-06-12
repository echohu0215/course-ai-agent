import {
  StateSchema,
  StateGraph,
  MessagesValue,
  ReducedValue,
  type GraphNode,
  ConditionalEdgeRouter,
  START,
  END,
} from "@langchain/langgraph";
import { llm } from "../llm";
import { calculatorTool } from "../tools/calculator";
import { z } from "zod";
import {
  SystemMessage,
  AIMessage,
  ToolMessage,
  HumanMessage,
} from "@langchain/core/messages";

// 1. 定义工具和模型
const toolsByName = {
  [calculatorTool.name]: calculatorTool,
};
const tools = Object.values(toolsByName);
const modelWithTools = llm.bindTools(tools);

// 2. 定义 State
// StateSchema 提供了一个统一的 API，用于定义 LangGraph 的状态模式。
const MessagesState = new StateSchema({
  messages: MessagesValue,
  llmCalls: new ReducedValue(z.number().default(0), {
    reducer: (x, y) => x + y,
  }),
});

// 3. 定义模型节点
const llmCall: GraphNode<typeof MessagesState> = async (state) => {
  const { messages } = state;
  const systemMessage = new SystemMessage(
    "你是一个智能助手，可以进行简单的数学运算",
  );
  const response = await modelWithTools.invoke([systemMessage, ...messages]);

  return {
    messages: [response],
    llmCalls: 1,
  };
};

// 4. 定义工具节点
const toolNode: GraphNode<typeof MessagesState> = async (state) => {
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

// 5.定义结束逻辑
// 条件边函数用于根据大语言模型是否进行了工具调用，将流程路由至工具节点或结束节点。
const shouldContinue: ConditionalEdgeRouter<typeof MessagesState> = (state) => {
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

// 6.构建并编译智能体
// 该智能体使用 StateGraph 类构建，并通过 compile 方法进行编译。
const agent = new StateGraph(MessagesState)
  .addNode("llmCall", llmCall)
  .addNode("toolNode", toolNode)
  .addEdge(START, "llmCall")
  .addConditionalEdges("llmCall", shouldContinue, ["toolNode", END])
  .addEdge("toolNode", "llmCall")
  .compile();

const chat = async (input: string) => {
  const result = await agent.invoke({
    messages: [new HumanMessage(input)],
  });
  for (const message of result.messages) {
    console.log(`[${message.type}]: ${message.text}`);
  }
};

chat("请计算 1 + 1");
