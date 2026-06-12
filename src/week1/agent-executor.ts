import { llm } from "../llm";
import { calculatorTool } from "../tools/calculator";
import { weatherTool } from "../tools/weather";
import { createAgent } from "langchain";
import { HumanMessage } from "@langchain/core/messages";

const agent = createAgent({
  model: llm,
  tools: [calculatorTool, weatherTool],
  systemPrompt: "你是一个有帮助的助手。你可以使用计算器和天气查询工具。",
});

export const chatWithAgent = async (input: string) => {
  const messages = [new HumanMessage(input)];
  const res = await agent.invoke({
    messages,
  });
  console.log(res.messages.at(-1)?.content);
};
