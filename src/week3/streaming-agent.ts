import { createAgent } from "langchain";
import { calculatorTool } from "../tools/calculator";

// 1. 初始化模型
import { llm } from "../llm";

// 2. 创建智能体
const agent = createAgent({
  model: llm,
  tools: [calculatorTool],
  systemPrompt: "你是一个有帮助的助手，请用中文回答。", // systemPrompt 是 v1 中的标准写法
});

// 3. 使用 Agent (invoke)
async function main() {
  const userInput = "帮我计算 32 加 87 等于多少？";
  console.log(`👤 用户: ${userInput}\n🤖 助手: `);

  // 使用 stream 方法获取一个异步可迭代对象
  const stream = await agent.stream(
    {
      messages: [{ role: "user", content: userInput }],
    },
    { streamMode: "values" }, // 启用 streamMode
  );
  // 遍历流中的每个数据块
  for await (const chunk of stream) {
    // 检查 chunk.messages 是否存在且为数组
    if (chunk.messages && Array.isArray(chunk.messages)) {
      // 获取数组中最后一个元素
      const lastMsg = chunk.messages.at(-1);
      if (lastMsg && lastMsg.content) {
        // 处理可能的不同类型的内容
        let contentStr = "";
        if (typeof lastMsg.content === "string") {
          contentStr = lastMsg.content;
        } else if (Array.isArray(lastMsg.content)) {
          // 如果是数组，提取其中的文本内容
          contentStr = lastMsg.content.map(item => {
            if (typeof item === "string") {
              return item;
            } else if (item && typeof item === "object" && "text" in item) {
              return (item as any).text || "";
            } else {
              return String(item);
            }
          }).join("");
        } else {
          contentStr = String(lastMsg.content);
        }
        
        // 模拟打字机效果，逐个字符输出
        process.stdout.write(contentStr);
      }
    }
  }
  console.log("\n"); // 结束后换行
}

main().catch(console.error);
