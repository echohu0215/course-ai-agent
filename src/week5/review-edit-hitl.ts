import {
  Command,
  MemorySaver,
  START,
  END,
  StateGraph,
  StateSchema,
  interrupt,
  INTERRUPT,
  isInterrupted,
} from "@langchain/langgraph";
import * as z from "zod";
import * as readline from "readline/promises";

// 设置命令行交互界面
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const State = new StateSchema({
  generatedText: z.string(),
});

const graph = new StateGraph(State)
  .addNode("review", async (state) => {
    const updated = interrupt({
      instruction: "审阅编辑文本",
      data: state.generatedText,
    });

    return {
      generatedText: updated,
    };
  })
  .addEdge(START, "review")
  .addEdge("review", END)
  .compile({ checkpointer: new MemorySaver() });

const config = { configurable: { thread_id: "review-42" } };
const main = async () => {
  // 执行 interrupt() 并暂停
  const initial = await graph.invoke({ generatedText: "初稿文本" }, config);

  //   console.log(initial);

  // 处理中断：读取 interrupt() 传入的载荷并请求用户输入
  let interrupt: any = {};
  if (isInterrupted(initial)) {
    interrupt = initial[INTERRUPT][0] as any;
    console.log(`\n[中断请求]: ${interrupt.value.instruction}`);
    console.log(`当前内容: "${interrupt.value.data}"`);
  }

  const userInput = await rl.question(
    "请输入修改后的内容 (或直接回车保持不变): ",
  );

  //   恢复中断
  const finalState = await graph.invoke(
    new Command({ resume: userInput.trim() || interrupt.value.data }),
    config,
  );
  console.log("结果：", finalState.generatedText);

  rl.close();
};

main();
