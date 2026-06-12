import crypto from "crypto";
import readline from "readline";

import { loadKnowledgeBase } from "./rag/ingest";
import { agent } from "./rag/agent";
import { searchDocs } from "./rag/search";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

let currentThreadId = crypto.randomUUID();

const DOCS_PATH = "./src/docs";

console.log(`
=================================

🤖 企业知识库助手

init 
upload <文件路径>
chat <问题>
search <关键词>
clear
help
exit

=================================
`);

const printHelp = () => {
  console.log(`
  ==============================

init
加载 src/docs 目录

upload <文件路径>
导入单个文件

chat <问题>
知识库问答

search <关键词>
查看检索结果

clear
清空记忆

help
帮助

exit
退出程序

==============================
  `);
};

// 聊天
const chat = async (question: string) => {
  const result = await agent.invoke(
    {
      messages: [
        {
          role: "user",
          content: question,
        },
      ],
    },
    {
      configurable: {
        thread_id: currentThreadId,
      },
    },
  );

  const answer = result.messages.at(-1);

  console.log("\n🤖");
  console.log(answer?.content);
};

// 清空记忆
const clearMemory = () => {
  currentThreadId = crypto.randomUUID();

  console.log("✅ 当前会话记忆已清空");
};

const exitProgram = () => {
  console.log("\n👋 再见");
  rl.close();
  process.exit(0);
};

const initDocs = async () => {
  console.log("\n📚 正在初始化知识库...");

  await loadKnowledgeBase(DOCS_PATH, {
    rebuild: true,
  });
  console.log("✅ 初始化完成\n");
};

const uploadFile = async (filePath: string) => {
  console.log(`\n📄 正在导入: ${filePath}`);

  await loadKnowledgeBase(filePath);

  console.log("✅ 导入完成\n");
};

const ask = async () => {
  rl.question("> ", async (input) => {
    const query = input.trim();
    try {
      if (!query) {
        return ask();
      }
      const [command, ...args] = query.split(" ");
      const arg = args.join(" ");
      switch (command) {
        case "init":
          await initDocs();
          break;
        case "upload":
          await uploadFile(arg);
          break;
        case "chat":
          await chat(arg);
          break;
        case "search":
          await searchDocs(arg);
          break;
        case "clear":
          clearMemory();
          break;
        case "help":
          printHelp();
          break;
        case "exit":
          exitProgram();
          break;

        default:
          console.log("\n❌ 未知命令");

          printHelp();
      }
    } catch (error) {
      console.error(error);
    }
    ask();
  });
};

ask();