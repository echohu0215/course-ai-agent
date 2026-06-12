import { OpenAIEmbeddings } from "@langchain/openai";
import { TextLoader } from "../loader/fileLoader";
import { getFilePath } from "../utils/util";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Chroma } from "@langchain/community/vectorstores/chroma";
// import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeVectorStoreService } from "./vector-store/pinecone-store";
// import { embedding } from "./embeddings/embedding";
// import { pineconeIndex } from "./vector-store/pinecone";
import "dotenv/config";

// 1.加载文档
const loadTextFile = async (filePath: string) => {
  console.log("📄 加载文本文件...");
  const loader = new TextLoader(filePath);
  const docs = await loader.load();
  return docs;
};

// 2.文本分块
const splitText = async () => {
  console.log("✂️ 文本分块...");
  const docs: any = await loadTextFile(getFilePath("history.txt"));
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
  console.log("🚀 初始化embedding模型...");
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
  console.log("📦 创建向量存储...");
  const chunks: any = await splitText();
  const embedding = await initEmbedding();
  //   内存向量库
  //   const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embedding);
  //   本地向量库
  //   const vectorStore = await Chroma.fromDocuments(chunks, embedding, {
  //     collectionName: "knowledge",
  //     url: "http://localhost:8000",
  //   });
  //   云端向量库
  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY!,
  });

  const pineconeIndex = pinecone.index({
    name: process.env.PINECONE_INDEX_NAME!,
  });
  console.log("🚀 创建向量存储Index...");

  //   自己封装的方法，成功
  const vectorStore = new PineconeVectorStoreService(embedding, pineconeIndex);
  await vectorStore.addDocuments(chunks);

  // 原生方法，但一直报错，不用
  //   const vectorStore = await PineconeStore.fromExistingIndex(embedding, {
  //     pineconeIndex,
  //   });
  //   await vectorStore.addDocuments(chunks);
  console.log("✅ 向量存储已构建");
  return vectorStore;
};

// 4.执行检索
const main = async () => {
  const query = "AI开始于哪一年？";
  console.log(`\n🔍 查询: "${query}"`);
  const vectorStore = await createVectorStore();
  const results = await vectorStore.similaritySearch(query, 2);

  console.log(`\n📚 检索结果 (Top 2):`);
  console.log(`\n 找到 ${results.length} 个匹配结果:`);
  results.forEach((result: any, i: any) => {
    console.log(`\n${i + 1}. 相似度排名 ${i + 1}`);
    console.log(
      `   内容: ${(result.pageContent || result.metadata.text || "").slice(0, 150)}...`,
    );
    console.log(`   来源: ${result.metadata.source}`);
  });
};

// 测试模型，将输出的vector.length填入pinecone中的dimension
const test = async () => {
  const embeddings = new OpenAIEmbeddings({
    apiKey: process.env.ALIBABA_TONGYI_API_KEY,
    model: "text-embedding-v4",
    configuration: {
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    },
  });

  const vector = await embeddings.embedQuery("hello");

  console.log(vector.length);
};

// 测试pinecone写入向量成功
const test2 = async () => {
  const chunks: any = await splitText();
  const embedding = await initEmbedding();
  const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY!,
  });

  const pineconeIndex = pinecone.index({
    name: process.env.PINECONE_INDEX_NAME!,
  });
  console.log("🚀 创建向量存储Index...");
  console.log("index", process.env.PINECONE_INDEX_NAME);
  console.log(pineconeIndex.upsert.toString());

  const stats = await pineconeIndex.describeIndexStats();
  console.log(stats);

  const vectors = await embedding.embedDocuments(
    chunks.map((c: any) => c.pageContent),
  );

  const records = vectors.map((v, i) => ({
    id: crypto.randomUUID(),
    values: v,
  }));

  console.log("vectors.length", vectors.length);

  console.log("records.length", records.length);

  await pineconeIndex.upsert({ records });

  console.log("upsert success");
};

main();
// test();
// test2();
