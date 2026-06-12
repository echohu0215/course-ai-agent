import fs from "fs";
import path from "path";

import { Chroma } from "@langchain/community/vectorstores/chroma";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { ChromaClient } from "chromadb";
import { embedding } from "../embeddings/embedding";
import { DirectoryLoader, TextLoader } from "../../loader/fileLoader";

type LoadOptions = {
  rebuild?: boolean;
};

const COLLECTION_NAME = "knowledge";
const CHROMA_URL = "http://localhost:8000";

/**
 * 加载知识库
 *
 * 支持:
 * - PDF
 * - TXT
 * - MD
 * - 单文件
 * - 整个目录
 */
export async function loadKnowledgeBase(
  kbPath: string,
  options: LoadOptions = {},
) {
  const startTime = Date.now();

  const { rebuild = false } = options;

  console.log("\n📚 开始加载知识库");
  console.log(`📂 路径: ${kbPath}`);

  if (!fs.existsSync(kbPath)) {
    throw new Error(`路径不存在: ${kbPath}`);
  }

  const docs = await loadDocuments(kbPath);

  if (docs.length === 0) {
    console.log("⚠️ 未找到可导入文档");

    return;
  }

  console.log(`📄 文档数: ${docs.length}`);

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50,
  });

  const chunks = await splitter.splitDocuments(docs);

  chunks.forEach((chunk, index) => {
    chunk.metadata = normalizeMetadata(chunk.metadata, index);
  });

  console.log(`✂️ Chunk数: ${chunks.length}`);

  const client = new ChromaClient({
    host: "localhost",
    port: 8000,
    ssl: false,
  });

  if (rebuild) {
    try {
      await client.deleteCollection({
        name: COLLECTION_NAME,
      });

      console.log("🗑️ 已删除旧Collection");
    } catch {}
  }

  await client.getOrCreateCollection({
    name: COLLECTION_NAME,
  });

  const vectorStore = await Chroma.fromExistingCollection(embedding, {
    collectionName: COLLECTION_NAME,

    url: CHROMA_URL,
  });

  await vectorStore.addDocuments(chunks);

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log("\n🎉 导入完成");

  console.log(`📚 Collection: ${COLLECTION_NAME}`);

  console.log(`📄 文档数: ${docs.length}`);

  console.log(`✂️ Chunk数: ${chunks.length}`);

  console.log(`⏱️ 耗时: ${duration}s`);

  return {
    collection: COLLECTION_NAME,

    documents: docs.length,

    chunks: chunks.length,

    duration,
  };
}

/**
 * 加载文档
 */
async function loadDocuments(targetPath: string): Promise<any[]> {
  const stats = fs.statSync(targetPath);

  let docs: any[] = [];

  if (stats.isDirectory()) {
    const loader = new DirectoryLoader(targetPath, {
      ".txt": (filePath) => new TextLoader(filePath),

      ".md": (filePath) => new TextLoader(filePath),

      ".pdf": (filePath) => new PDFLoader(filePath),
    });

    docs = await loader.load();
  } else {
    docs = await loadSingleFile(targetPath);
  }

  return docs;
}

/**
 * 加载单文件
 */
async function loadSingleFile(filePath: string): Promise<any[]> {
  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case ".pdf": {
      const loader = new PDFLoader(filePath);

      return await loader.load();
    }

    case ".txt":
    case ".md": {
      const loader = new TextLoader(filePath);

      return await loader.load();
    }

    default:
      throw new Error(`不支持的文件类型: ${ext}`);
  }
}

function normalizeMetadata(metadata: Record<string, any>, chunkId: number) {
  return {
    source: metadata?.source ?? "",

    filename: path.basename(metadata?.source ?? ""),

    page: metadata?.loc?.pageNumber ?? metadata?.page ?? 0,

    chunkId,
  };
}
