import { llm } from "../llm";
import { calculatorTool } from "../tools/calculator";
import { createAgent } from "langchain";
import { HumanMessage } from "@langchain/core/messages";

const agent = createAgent({
  model: llm,
  tools: [calculatorTool],
  systemPrompt: "你是一个数学助手，可以使用计算器工具。一次只做一个运算。",
});

export const chatWithAgent = async (input: string) => {
  const messages = [new HumanMessage(input)];
  const res = await agent.invoke({
    messages,
  });
  console.log("🤖 最终回复:",res.messages.at(-1)?.content);
};

chatWithAgent("帮我计算 123 乘以 456 等于多少？")
