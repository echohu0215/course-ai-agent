import { createAgent, summarizationMiddleware } from "langchain"; // 从 langchain 导入中间件
import { llm } from "../llm";

// 创建一个智能体，并使用 summarizationMiddleware 作为中间件
const summaryMw = summarizationMiddleware as any;
const agent = createAgent({
  model: llm,
  // 添加中间件：当对话超过 1000 个 token 时进行总结
  middleware: [
    summaryMw({
      model: llm, // 用于执行总结的模型
      trigger: { tokens: 1000 }, // 触发阈值
      keep: {
        messages: 20,
      }
    }),
  ],
  systemPrompt: "你是一个有帮助的助手，请用中文回答。", // 系统提示
});

const chat = async () => {
    // 模拟一段非常长的对话
    for (let i = 0; i < 5; i++) {
        const result = await agent.invoke({
            messages: [
                { role: "user", content: `请重复我这句话：这是第${i+1}次测试。` }
            ],
        });
        console.log(`回复 ${i+1}:`, result.messages.at(-1)?.content);
    }
}

chat();
