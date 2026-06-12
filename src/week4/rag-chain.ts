import { OpenAIEmbeddings } from "@langchain/openai";
import { TextLoader } from "../loader/fileLoader";
import { llm } from "../llm";
import { getFilePath } from "../utils/util";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import "dotenv/config";

// 1.加载文档
const loadTextFile = async (filePath: string) => {
  const loader = new TextLoader(filePath);
  const docs = await loader.load();
  return docs;
};

// 2.文本分块
const splitText = async () => {
  const docs: any = await loadTextFile(getFilePath("ai.txt"));
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 20,
  });
  const chunks = await splitter.splitDocuments(docs);
  console.log(`分块成 ${chunks.length} 个文本块`);
  return chunks;
};

// 3.初始化embedding模型
const initEmbedding = async () => {
  //   console.log("🚀 初始化embedding模型...");
  const embedding = new OpenAIEmbeddings({
    apiKey: process.env.ALIBABA_TONGYI_API_KEY,
    model: "text-embedding-v4",
    batchSize: 10, // 很重要
    configuration: {
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    },
  });
  return embedding;
};

// 4. 创建向量存储
const createVectorStore = async () => {
  //   console.log("📦 创建向量存储...");
  const chunks: any = await splitText();
  const embedding = await initEmbedding();
  //   本地向量库
  const vectorStore = await Chroma.fromDocuments(chunks, embedding, {
    collectionName: "knowledge",
    url: "http://localhost:8000",
  });

  //   console.log("✅ 向量存储已构建");
  return vectorStore;
};

const main = async () => {
  const vectorStore = await createVectorStore();
  //   asRetriever：使原本不是检索器的对象（比如一个 VectorStore 向量存储实例）具备统一的检索接口（通常包含 get_relevant_documents 或 invoke 等方法），方便直接用于检索问答链等流程。
  const retriever = vectorStore.asRetriever({ k: 3 });
  console.log(`✅ 索引完成，检索时返回 Top 3`);

  //   阶段2：检索增强生成链
  console.log("\n🔗 阶段2: 构建 RAG 链...");

  //   构建提示词模版
  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      `你是一个基于知识库的问答助手。请根据以下上下文回答问题。
如果上下文中没有相关信息，请直接说"根据现有资料无法回答这个问题"。
不要编造答案。

<context>
{context}
</context>`,
    ],
    ["human", "{input}"],
  ]);

  //   自定义检索函数
  const retrieverDocs = async (question: string) => {
    const docs = await retriever.invoke(question);
    return docs.map((doc) => doc.pageContent).join("\n\n---\n\n");
  };

  // RAG 链: 检索 → 格式化 → 拼接 Prompt → LLM 生成
  const ragChain = async (question: string) => {
    console.log(`\n👤 用户问题: ${question}`);
    const context = await retrieverDocs(question);
    console.log(`📖 检索到的上下文 (前200字符): ${context.slice(0, 200)}...`);

    const formattedPrompt = await prompt.format({
      input: question,
      context,
    });

    const result = await llm.invoke(formattedPrompt);
    console.log(`\n🤖 AI 回答: ${result.content}`);
    return result.content;
  };

  // ========== 测试 ==========
  await ragChain("RAG 的核心流程是什么？");
  await ragChain("RAG 相比纯大模型有哪些优势？");
};

main().catch((err) => console.error(err));