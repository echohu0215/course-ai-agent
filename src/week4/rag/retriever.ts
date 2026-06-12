import { tool } from "langchain";
import { z } from "zod";
import { getStore } from "../vector-store/chroma-store";

export const retrieverTool = tool(
  async ({ query }) => {
    const store = await getStore();
    const docs = await store.similaritySearch(query);
    return JSON.stringify(
      docs.map((doc) => ({
        content: doc.pageContent,

        source: doc.metadata.source,
      })),
    );
  },
  {
    name: "knowledge_search",
    description: "使用知识库进行检索，并返回结果。",
    schema: z.object({
      query: z.string(),
    }),
  },
);
