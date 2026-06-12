import { createAgent } from "langchain";

// 1. 初始化模型
import { llm } from "../llm";

// 2. 创建智能体
const agent = createAgent({
    model: llm,
    systemPrompt: "你是一个有帮助的助手，请用中文回答。", // systemPrompt 是 v1 中的标准写法
});

// 3. 使用 Agent (invoke)
async function main() {
    const result = await agent.invoke({
        messages: [
            { role: "user", content: "你好，请问什么是 LangChain Agent?" }
        ],
    });
    // 注意：createAgent 的 result 对象通常包含一个 messages 数组
    console.log("智能体回复:", result.messages.at(-1)?.content);
}

main().catch(console.error);