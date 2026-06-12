import { z } from "zod";

// 1. 基础类型
export const StringSchema = z.string();
export const NumberSchema = z.number();
export const BooleanSchema = z.boolean();

// 2.对象类型（最常用）
export const PersonSchema = z.object({
  name: z.string().min(1, "姓名不能为空"),
  age: z.number().int().min(0).max(150, "年龄超出范围"),
  email: z.email("邮箱格式不正确"),
  isActive: z.boolean().default(true),
});

// 3. 数组类型
export const ArraySchema = z.array(z.string());

// 4.联合类型（枚举）
export const statusSchema = z.enum(["pending", "fulfilled", "rejected"]);

// 5.可选字段optional和默认值default
export const configSchema = z.object({
  timeout: z.number().default(5000),
  retryCount: z.number().optional(),
  tags: z.array(z.string()).default([]),
});

// 测试zod验证
export const testZod = async () => {
  // 正确数据
  const validPerson = {
    name: "张三",
    age: 25,
    email: "zhangsan@example.com",
  };
  const parsed1 = PersonSchema.parse(validPerson);
  console.log("zod验证结果：", parsed1);

  // 错误数据
  try {
    const invalidPerson = {
      name: "",  // 空字符串，违反 min(1)
      age: 200,  // 超出 max(150)
      email: "not-an-email",
    };
    PersonSchema.parse(invalidPerson);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.log("❌ 验证失败:", error);
    }
  }

  // safeParse 不抛异常（推荐）
  const result = PersonSchema.safeParse({
    name: "李四",
    age: -5,  // 负数，无效
    email: "lisi@test.com",
  });
  
  if (result.success) {
    console.log("✅", result.data);
  } else {
    console.log("❌ 错误详情:", result.error);
  }
};
