import { llm } from "../../llm.js";
import { z } from "zod";

// 定义菜谱信息结构
const RecipeSchema = z.object({
  name: z.string(),
  prepTime: z.number().describe("准备时间，单位：分钟"),
  cookTime: z.number().describe("烹饪时间，单位：分钟"),
  ingredients: z.array(z.string()),
  steps: z.array(z.string()).max(5, "步骤不超过5步"),
  difficulty: z.enum(["简单", "中等", "困难"]),
});

type Recipe = z.infer<typeof RecipeSchema>;

// Few-shot 示例
const examples = [
  {
    input:
      "番茄炒蛋怎么做？番茄2个，鸡蛋3个，盐糖适量。先炒蛋，再炒番茄，混合调味。",
    output: {
      name: "番茄炒蛋",
      prepTime: 5,
      cookTime: 10,
      ingredients: ["番茄 2个", "鸡蛋 3个", "盐 适量", "糖 适量"],
      steps: [
        "番茄切块，鸡蛋打散",
        "热油炒鸡蛋至凝固，盛出",
        "炒番茄至软烂",
        "加入鸡蛋混合",
        "加盐糖调味出锅",
      ],
      difficulty: "简单",
    },
  },
  {
    input:
      "红烧肉的做法。五花肉500g，姜葱，冰糖，酱油。肉焯水，炒糖色，炖1小时。",
    output: {
      name: "红烧肉",
      prepTime: 15,
      cookTime: 60,
      ingredients: [
        "五花肉 500g",
        "姜 适量",
        "葱 适量",
        "冰糖 20g",
        "酱油 适量",
      ],
      steps: [
        "五花肉切块焯水",
        "锅中炒冰糖至焦黄",
        "加入肉块翻炒上色",
        "加姜葱酱油和水",
        "小火炖1小时收汁",
      ],
      difficulty: "中等",
    },
  },
];

export const extractRecipeWithFewShot = async (
  text: string,
): Promise<Recipe | null> => {
  // 构建包含示例的提示词
  const examplesText = examples
    .map((example) => {
      return `
      用户：${example.input}
      助手：${JSON.stringify(example.output, null, 2)}
    `;
    })
    .join("\n");
  const prompt = `
  你是一个菜谱信息提取助手。请严格按照以下示例的 JSON 格式输出。

  ## 示例
  ${examplesText}

  ## 当前任务
  用户：${text}
  助手：$
  只返回JSON，不要有其他内容
  `;
  console.log("📝 Few-shot Prompt 长度:", prompt.length, "字符");

  const res = await llm.invoke(prompt);
  const content = res.content.toString();

  console.log("📝 LLM 原始输出:\n", content);

  // 提取 JSON
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.log("❌ 未找到 JSON");
    return null;
  }

  const result = RecipeSchema.safeParse(JSON.parse(jsonMatch[0]));

  if (!result.success) {
    console.log("❌ JSON 解析失败:", result.error);
    return null;
  }
  console.log("✅ 菜谱提取成功:", result.data);
  return result.data;
};
