import {
  Command,
  MemorySaver,
  START,
  END,
  StateGraph,
  StateSchema,
  interrupt,
} from "@langchain/langgraph";
import z from "zod";
import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

// 1. 创建一个状态模式
const State = new StateSchema({
  actionDetails: z.string(),
  status: z.enum(["pending", "approved", "rejected"]).nullable(),
});

// 2. 构建图逻辑
const graphBuilder = new StateGraph(State)
  .addNode("approval", async (state) => {
    // 触发中断：这里会暂停执行，并将对象暴露给外部/前端
    const decision = interrupt({
      question: "请审批以下操作？ (yes/no)",
      details: state.actionDetails,
    });

    return new Command({ goto: decision ? "proceed" : "cancel" });
  }, { ends: ['proceed', 'cancel'] })
  .addNode("proceed", () => ({ status: "approved" }))
  .addNode("cancel", () => ({ status: "rejected" }))
  .addEdge(START, "approval")
  .addEdge("proceed", END)
  .addEdge("cancel", END);

// 3.编译并配置持久化存储
const checkpointer = new MemorySaver();
const graph = graphBuilder.compile({ checkpointer });

// 4. 运行与交互
const main = async () => {
  const config = { configurable: { thread_id: "my-thread-123" } };
  const rl = readline.createInterface({ input, output });

  // 第一步：运行直到触发 interrupt
  let result:any = await graph.invoke(
    { actionDetails: "转账 500 元", status: "pending" },
    config,
  );
  // 此时 result.__interrupt__ 包含中断信息
  //   console.log("中断原因:", result);

  // 检查是否中断
  if (result.__interrupt__ && result.__interrupt__.length > 0) {
    const interruptInfo = result.__interrupt__[0].value;
    console.log(`\n--- 待审批 ---`);
    console.log(`详情: ${interruptInfo.details}`);

    // 第二步：外部人工审核后，传入 Command 恢复执行
    // 使用 readline 获取用户输入
    const answer = await rl.question(interruptInfo.question + " ");
    const resumeValue = answer.trim().toLowerCase() === "yes";

    // 继续运行，并传入 resume 参数
    result = await graph.invoke(new Command({ resume: resumeValue }), config);
  }

  console.log(
    `\n结果: 转账已${result.status === "approved" ? "成功" : "取消"}`,
  );
  rl.close();
};

main();
