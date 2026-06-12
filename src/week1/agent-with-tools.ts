import { llm } from "../llm";
import { calculatorTool } from "../tools/calculator";
import { BaseMessage, HumanMessage } from "@langchain/core/messages";

// 将工具绑定到模型上
const llmWithTools = llm.bindTools([calculatorTool]);

export const startLLMWithTools = async () => {
  const messages: BaseMessage[] = [
    new HumanMessage({ content: "帮我计算 123 加上 456 等于多少" }),
  ];

  // 第一步：让 LLM 决定是否调用工具
  const res = await llmWithTools.invoke(messages);
  messages.push(res);

  // 👉 如果触发 tool call
  if (
    res.tool_calls &&
    Array.isArray(res.tool_calls) &&
    res.tool_calls.length > 0
  ) {
    for (const tool_call of res.tool_calls || []) {
      // 第二步：执行工具
      console.log("🔧 LLM 想要调用工具：", tool_call.name);
      console.log("📥 工具参数：", tool_call.args);

      if (tool_call.name === "calculator") {
        const toolResult = await calculatorTool.invoke(tool_call);
        messages.push(toolResult);
      }
      
    }

    // 第三步：把工具结果喂回 LLM（关键！）
    const finalRes = await llmWithTools.invoke(messages);
    console.log("✅ 最终答案：", finalRes.text);
  } else {
    console.log("LLM 的回答：", res.content);
  }
};
