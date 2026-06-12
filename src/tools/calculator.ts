import { tool } from "langchain"
import { z } from "zod"

// 定义计算器工具
export const calculatorTool = tool(
  async({ operation, a, b }) => {
    switch (operation) {
      case "add":
        return (a + b).toString()
      case "subtract":
        return (a - b).toString()
      case "multiply":
        return (a * b).toString()
      case "divide":
        return (a / b).toString()
      default:
        return "Invalid operation"
    }
  },
  {
    name: "calculator",
    description: "执行数学运算",
    schema: z.object({
      operation: z.enum(["add", "subtract", "multiply", "divide"]),
      a: z.number(),
      b: z.number(),
    }),
  }
)
