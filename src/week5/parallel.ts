import { Annotation, StateGraph, START, END, Send } from "@langchain/langgraph";

// 1. 定义状态，使用 reducer 来汇聚结果 (例如追加到数组)
const ParallelState = Annotation.Root({
  items: Annotation<string[]>({
    reducer: (current, update) => [
      ...(current || []),
      ...(Array.isArray(update) ? update : [update]),
    ],
    default: () => [],
  }), // 待处理项
  results: Annotation<string[]>({
    // 处理结果
    reducer: (current, update) => [
      ...(current || []),
      ...(Array.isArray(update) ? update : [update]),
    ],
    default: () => [],
  }),
});

// 2. 并行分发函数：为每个 item 创建一个 Send 对象(Fan-out)
const continueToParallel = (state: typeof ParallelState.State) => {
  return state.items.map(
    (item) =>
      new Send("processItem", {
        items: [],
        results: [`处理：${item}`],
      }),
  );
};

// 3. 单个处理节点
const processItem = async (state: typeof ParallelState.State) => {
  const result = state.results[0];
  await new Promise((resolve) => setTimeout(resolve, 100));
  console.log(`[处理] ${result}`);
  return { results: [`${result} -> 完成`] };
};

// 4. 汇总节点(Fan-in)
const aggregate = async (state: typeof ParallelState.State) => {
  console.log("[汇总] 所有任务完成");
  return { results: [`汇总结果: 共处理 ${state.results.length} 项`] };
};

// 5. 构建图
const graph = new StateGraph(ParallelState)
  .addNode("processItem", processItem)
  .addNode("aggregate", aggregate)

  // 流程: START -> router -> (并行执行 A, B, C) -> aggregateNode -> END
  .addConditionalEdges(START, continueToParallel)
  .addEdge("processItem", "aggregate")
  .addEdge("aggregate", END)
  .compile();

const main = async () => {
  const result = await graph.invoke({
    items: ["任务A", "任务B", "任务C", "任务D"],
    results: [],
  });
  console.log("最终结果:", result);
};

main();
