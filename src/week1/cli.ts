// 命令行交互入口
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { chatWithAgent } from "./agent-executor";

// 创建交互界面
const rl = readline.createInterface({ input, output });

// 打印欢迎语
console.log(`
╔════════════════════════════════════╗
║    🤖 你的 AI 命令行助手           ║
║    支持：计算器 + 天气查询         ║
║    输入 "exit" 退出                ║
╚════════════════════════════════════╝
`);

const main = async () => { 
    while(true) {
        const input = await rl.question("\n💬 你：");
        if(input.toLocaleLowerCase() === "exit") {
            console.log("👋 Bye!");
            rl.close();
            break;
        }

        if(input.trim() === "") continue;

        console.log(`\n🤖 AI 思考中...`);
        await chatWithAgent(input);
    }
};

main().catch(console.error);