import { tool } from "@langchain/core/tools";
import { interrupt } from "@langchain/langgraph";
import z from "zod";

export const sendEmailTool = tool(
  async ({ to, subject, body }) => {
    const response = interrupt({
      action: "send_email",
      to,
      subject,
      body,
      message: "是否批准发送此电子邮件？",
    });

    if (response.action === "approve") {
      const finalTo = response.to ?? to;
      const finalSubject = response.subject ?? subject;
      const finalBody = response.body ?? body;
      console.log("🌟[sendEmailTool]", finalTo, finalSubject, finalBody);
      return `已向以下邮箱发送邮件： ${finalTo}`;
    }

    return "电子邮件已被用户取消";
  },
  {
    name: "send_email",
    description: "向收件人发送电子邮件",
    schema: z.object({
      to: z.string(),
      subject: z.string(),
      body: z.string(),
    }),
  },
);
