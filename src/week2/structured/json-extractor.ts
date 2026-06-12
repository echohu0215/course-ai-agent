import { llm } from "../../llm";
import { z } from "zod";

// 定义期望的JSON结构
const PersonSchema = z.object({
  name: z.string(),
  age: z.number(),
  occupation: z.string(),
  city: z.string().optional(),
});

type Person = z.infer<typeof PersonSchema>;

export const extractPersonInfo = async (text: string): Promise<Person | null> => {
  //   构建提示词，明确要求JSON输出
  const prompt = `
从以下文本中提取人去信息，只返回JSON格式，不要有任何其他文字。
文本内容：
${text}

请按一下JSON格式返回：
{
 "name": "姓名",
 "age": 年龄(数字),
 "occupation": "职业",
 "city": "城市（如果有的话）"
}

如果信息缺失，对应字段填null
`;

  const res = await llm.invoke(prompt);
  const content = res.content.toString();
  console.log("📝 LLM 原始输出:", content);

  // 尝试提取 JSON（处理可能的 markdown 包裹）
  let jsonStr = content;
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonStr = jsonMatch[0];
  }

  //   使用zod验证
  const result = PersonSchema.safeParse(JSON.parse(jsonStr));

  if (result.success) {
    console.log("✅ zod验证结果：", result.data);
    return result.data;
  } else {
    console.log("❌ zod验证结果：", result.error);
    return null;
  }
};
