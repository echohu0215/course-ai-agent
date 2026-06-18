import { tool } from "langchain/tools";
import { TavilySearch } from "@langchain/tavily";
import { z } from "zod";
import "dotenv/config";

const tavily:any = new TavilySearch({
  tavilyApiKey: process.env.TAVILY_API_KEY || "",
  maxResults: 3,
});

export const webSearchTool = tool(
  async ({ query }) => {
    try {
      const { results } = await tavily.invoke({ query });
      //   返回搜索出来的前三条结果数组
      return results;
    } catch (error) {
      console.error("Web search failed:", error);
      return `搜索失败: ${(error as Error).message}`;
    }
  },
  {
    name: "web_search",
    description: "通过搜索引擎获取实时信息，适合回答事实性问题。",
    schema: z.object({
      query: z.string().describe("搜索关键词"),
    }),
  },
);
