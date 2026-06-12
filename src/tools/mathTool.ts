// tools/mathTool.ts

import { tool } from "langchain";
import { evaluate } from "mathjs";
import { z } from "zod";

export const mathTool = tool(
  async ({ expression }) => {
    try {
      const result = evaluate(expression);

      return JSON.stringify({
        success: true,
        expression,
        result,
      });
    } catch (error) {
      return JSON.stringify({
        success: false,
        error: "表达式计算失败",
      });
    }
  },
  {
    name: "calculator",
    description: `
用于所有数学计算。

当用户提到：

- 加减乘除
- 百分比
- 利率
- 面积
- 平均值
- 数学公式

必须调用本工具。

调用前先将自然语言转换为数学表达式。

示例：

用户：
小明有120元，花35元，又赚80元

expression:
120 - 35 + 80

用户：
本金10000，年化5%，3年后多少钱

expression:
10000 * (1 + 0.05)^3
`,
    schema: z.object({
      expression: z.string().describe("需要计算的数学表达式"),
    }),
  }
);
