import { tool } from "langchain";
import { z } from "zod";
import { llm } from "../llm";

export const summarizeTool = tool(
  async ({ text }) => {
    const response = await llm.invoke(`请总结以下内容（50字以内）：${text}`);
    return response.content.toString();
  },
  {
    name: "summarize",
    description: "总结文本",
    schema: z.object({ text: z.string() }),
  },
);
