import { tool } from "langchain";
import { z } from "zod";

// 模拟数据库
let events: { id: string; title: string; date: string; startTime: string }[] =
  [];

// 1.添加日程工具
export const addEventTool = tool(
  async ({ title, date, startTime }) => {
    const newEvent = { id: Date.now().toString(), title, date, startTime };
    events.push(newEvent);
    return `✅ 已添加日程: ${title} (${date} ${startTime})`;
  },
  {
    name: "add_event",
    description: "添加一个新日程",
    schema: z.object({
      title: z.string().describe("日程标题"),
      date: z.string().describe("日程日期, 格式为 YYYY-MM-DD"),
      startTime: z.string().describe("日程开始时间, 24小时制, 格式为 HH:mm"),
    }),
  },
);

// 2.查询日程工具
export const queryEventsTool = tool(
  async ({ date }) => {
    const filteredEvents = events.filter((event) => event.date === date);
    if (filteredEvents.length === 0) {
      return `没有在 ${date} 的日程`;
    }
    return (
      `在 ${date} 的日程有:\n` +
      filteredEvents
        .map((event) => `- ${event.title} (${event.startTime})`)
        .join("\n")
    );
  },
  {
    name: "query_events",
    description: "查询指定日期的日程",
    schema: z.object({
      date: z.string().describe("要查询的日期, 格式为 YYYY-MM-DD"),
    }),
  },
);

// 3.删除日程工具
export const deleteEventTool = tool(
  async ({ title, date }) => { 
    const initialLength = events.length;
    events = events.filter((e) => !(e.title === title && e.date === date));
    if (events.length < initialLength) {
        return `✅ 已删除日程: ${title} (${date})`;
    } else {
        return `没有找到日程: ${title} (${date})`;
    }
  },
  {
    name: "delete_event",
    description: "删除一个日程",
    schema: z.object({
      title: z.string().describe("日程标题"),
      date: z.string().describe("日程日期, 格式为 YYYY-MM-DD"),
    }),
  },
);
