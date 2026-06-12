import { createAgent, createMiddleware } from "langchain";
import { llm } from "../llm";

// 创建一个简单的中间件，记录每次调用的信息
const loggingMiddleware = createMiddleware({
  name: "loggingMiddleware",
  beforeModel: async ({messages}) => {
    console.log(`模型思考中......`);
    console.log(`⚙️ [中间件] 即将调用模型，消息数量: ${messages.length}`);
    return { messages }; // 必须返回修改后的状态
  },
});

const agent = createAgent({
  model: llm,
  middleware: [loggingMiddleware],
});

agent.invoke({ messages: [{ role: "user", content: "Hello!" }] });
