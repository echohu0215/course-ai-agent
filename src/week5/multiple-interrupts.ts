import {
  StateSchema,
  ReducedValue,
  Command,
  END,
  INTERRUPT,
  MemorySaver,
  START,
  StateGraph,
  interrupt,
  isInterrupted,
} from "@langchain/langgraph";
import { z } from "zod";

const State = new StateSchema({
  vals: new ReducedValue(z.array(z.string()).default([]), {
    reducer: (left, right) =>
      left.concat(Array.isArray(right) ? right : [right]),
  }),
});

const nodeA = (state: typeof State) => {
  const answer = interrupt("question_a");

  return {
    vals: [`a:${answer}`],
  };
};

const nodeB = (state: typeof State) => {
  const answer = interrupt("question_a");

  return {
    vals: [`b:${answer}`],
  };
};

const graph = new StateGraph(State)
  .addNode("nodeA", nodeA)
  .addNode("nodeB", nodeB)
  .addEdge(START, "nodeA")
  .addEdge(START, "nodeB")
  .addEdge("nodeA", END)
  .addEdge("nodeB", END)
  .compile({ checkpointer: new MemorySaver() });

const config = { configurable: { thread_id: "1" } };

const main = async () => {
  // 步骤 1：调用——两个并行节点均执行 interrupt() 并暂停
  const interruptedResult = await graph.invoke({ vals: [] }, config);
  console.log(interruptedResult);

  //   步骤 2：一次性恢复所有挂起的中断
  const resumeMap: Record<string, string> = {};
  if (isInterrupted(interruptedResult)) {
    for (const i of interruptedResult[INTERRUPT]) {
      if (i.id != null) {
        resumeMap[i.id] = `answer for ${i.value}`;
      }
    }
  }

  const result = await graph.invoke(new Command({ resume: resumeMap }), config);

  console.log("Final state:", result);
};

main();
