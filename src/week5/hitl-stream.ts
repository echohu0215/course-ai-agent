import {
  StateSchema,
  StateGraph,
  Command,
  MemorySaver,
  MessagesValue,
  START,
  END,
  GraphNode,
} from "@langchain/langgraph";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { interrupt } from "@langchain/langgraph";
import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const State = new StateSchema({
  messages: MessagesValue,
});

const humanNode: GraphNode<typeof State> = async (state) => {
  const userDecision = interrupt({
    prompt: "请审核当前记录是否可以提交:",
    data: state.messages[state.messages.length - 1],
  });
  return {
    messages: [...state.messages, new AIMessage(`人工审核结果: ${userDecision}`)],
  };
};

const graph = new StateGraph(State)
  .addNode("humanNode", humanNode)
  .addEdge(START, "humanNode")
  .addEdge("humanNode", END)
  .compile({ checkpointer: new MemorySaver() });

const rl = readline.createInterface({ input, output });

const runInteractionLoop = async () => {
  const config = { configurable: { thread_id: "thread-1" } };
  // 输入文本
  const input = await rl.question("请输入：");
  let streamInput: any = { messages: [new HumanMessage(input)] };

  while (true) {
    const stream = await graph.streamEvents(streamInput, {
      ...config,
      version: "v3",
    });

    // 这里是关键：同时遍历事件流，处理输出和中断
    // 使用 Promise.all 处理流式消费，防止循环阻塞
    await Promise.all([
      (async () => {
        for await (const message of stream.messages) {
          // 现在这里会有输出，因为我们在节点返回了 AIMessage
          for await (const token of message.text) {
            process.stdout.write(token);
          }
        }
      })(),
      (async () => {
        // 等待流结束以获取最终状态和中断状态
        await stream.output;
      })()
    ]);

    // 检查是否中断
    if (!stream.interrupted) {
      console.log("\n执行结束。");
      break;
    }

    // 获取中断信息并与用户交互
    const interruptInfo: any = stream.interrupts[0];
    console.log("\n[系统中断] 提示:", interruptInfo.payload.prompt);

    const userResponse = await rl.question("请输入命令：");
    streamInput = new Command({ resume: userResponse });
  }

  rl.close();
};

runInteractionLoop().catch(console.error);
