import { createAgent, summarizationMiddleware } from "langchain"; // 从 langchain 导入中间件
import { llm } from "../llm";
import {
  addEventTool,
  queryEventsTool,
  deleteEventTool,
} from "../tools/calendar-manager";
import { HumanMessage } from "@langchain/core/messages";

const summaryMw = summarizationMiddleware as any;
const agent = createAgent({
  model: llm,
  tools: [addEventTool, queryEventsTool, deleteEventTool],
  middleware: [
    // 自动压缩长对话历史，避免超出模型限制
    summaryMw({
      model: llm,
      trigger: { tokens: 4000, messages: 10 },
      keep: { messages: 20 },
    }),
  ],
  systemPrompt: `
        你是一个专业的日程管理助手。你拥有添加、查询、删除日程的能力。
        请根据用户的需求，调用合适的工具。
        在用户提出多个需求时，请一步步思考和执行。
    `,
});

export const calendarChat = async (input: string) => {
  console.log(`\n👤 用户: ${input}`);
  const messages = [new HumanMessage(input)];
  const res = await agent.invoke({
    messages,
  });
  console.log("🤖 助手:", res.messages.at(-1)?.content);
};

const startAgent = async () => {
  // 测试完整流程
  await calendarChat("请帮我添加一个日程，2026年6月10日下午3点，项目复盘会。");
  await calendarChat("请帮我添加一个日程，2026年6月10日上午9点半，团队早会。");
  await calendarChat("再帮我查询一下2026年6月10日有什么安排？");
  await calendarChat("请把2026年6月10日的项目复盘会删掉。");
  await calendarChat("现在再查询一下2026年6月10日有什么安排？");
};

startAgent();
