import {
  StateGraph,
  Annotation,
  START,
  END,
  MemorySaver,
} from "@langchain/langgraph";
import { webSearchTool } from "../tools/webSearch";
import { summarizeTool } from "../tools/summarize";
import { llm } from "../llm";

// 定义state
const ResearchState = Annotation.Root({
  query: Annotation<string>(),
  messages: Annotation<string[]>({
    reducer: (current, update) => [
      ...(current || []),
      ...(Array.isArray(update) ? update : [update]),
    ],
    default: () => [],
  }),
  searchResults: Annotation<string[]>({
    reducer: (current, update) => [
      ...(current || []),
      ...(Array.isArray(update) ? update : [update]),
    ],
    default: () => [],
  }),
  finalReport: Annotation<string | undefined>(),
  iteration: Annotation<number>({
    value: (current, update) => update, // 添加value属性,
    default: () => 0,
  }),
});

// 定义工具和模型
const toolsByName = {
  [webSearchTool.name]: webSearchTool,
  [summarizeTool.name]: summarizeTool,
};
const tools = Object.values(toolsByName);
const modelWithTools = llm.bindTools(tools);

// 节点：规划研究步骤
const planResearch = async (state: typeof ResearchState.State) => {
  console.log(`[规划] 查询: ${state.query}`);
  const response = await llm.invoke(
    `为以下研究问题规划搜索步骤: ${state.query}`,
  );
  return {
    messages: [`[规划] ${response.content}`],
  };
};

// 节点：执行搜索
const searchNode = async (state: typeof ResearchState.State) => {
  console.log(`[搜索] 第 ${state.iteration + 1} 轮`);

  const result = await webSearchTool.invoke({ query: state.query });
  return {
    searchResults: [...result],
    iteration: state.iteration + 1,
  };
};

// 节点：生成报告
const reportNode = async (state: typeof ResearchState.State) => {
  console.log(`[报告] 基于 ${state.searchResults.length} 条搜索记录生成报告`);
  const searchResults = state.searchResults
    .map((item: any) => {
      return `${item.title}\n${item.content}\n${item.url}`;
    })
    .join("\n\n");
  const report = await modelWithTools.invoke(
    `基于以下搜索结果，生成研究报告:\n${searchResults}`,
  );
  return {
    finalReport: report.content.toString(),
  };
};

// 路由：决定是否需要继续搜索
const shouldContinue = (state: typeof ResearchState.State) => {
  console.log(`[判断] 是否继续搜索`);
  if (state.iteration >= 3) return "report";
  if (state.searchResults.length < 2) return "search";
  return "report";
};

// 构建graph
const checkpointer = new MemorySaver();
const graph = new StateGraph(ResearchState)
  .addNode("plan", planResearch)
  .addNode("search", searchNode)
  .addNode("report", reportNode)

  .addEdge(START, "plan")
  .addEdge("plan", "search")
  .addConditionalEdges("search", shouldContinue)
  .addEdge("report", END)
  .compile({ checkpointer });

const config = { configurable: { thread_id: "my-thread-id" } };
const main = async () => {
  const query = "LangGraph 的核心概念是什么？";
  const result = await graph.invoke({ query }, config);
  console.log("\n========== 最终报告 ==========");
  console.log(result.finalReport);
};

main();
