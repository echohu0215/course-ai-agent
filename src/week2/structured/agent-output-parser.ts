import { z } from "zod";
import { llm } from "../../llm";
import { createAgent, providerStrategy, toolStrategy } from "langchain";

const ContactInfo = z.object({
  name: z.string().describe("联系人的姓名"),
  email: z.string().describe("联系人的email地址"),
  phone: z.string().describe("联系人的手机号码"),
});

export const startLLMAgentOutputParsert = async () => {
  const agent = createAgent({
    model: llm,
    tools: [],
    responseFormat: providerStrategy(ContactInfo),
  });

  const result = await agent.invoke({
    messages: [
      {
        role: "user",
        content:
          "从以下内容中提取联系信息：约翰·多伊，john@example.com，（555）123-4567",
      },
    ],
  });

  console.log(result.structuredResponse);
};
