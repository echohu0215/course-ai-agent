import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { TextLoader, DirectoryLoader } from "../loader/fileLoader";
import { getFilePath } from "../utils/util";
import fs from "fs";

// 1. 加载TXT文件
const loadTextFile = async (filePath: string) => {
  console.log("📄 加载文本文件...");
  const loader = new TextLoader(filePath);

  const docs: any = await loader.load();
  console.log(`加载了 ${docs.length} 个文档`);
  console.log(`内容预览: ${docs[0].pageContent.slice(0, 100)}...`);
  console.log(`元数据:`, docs[0].metadata);
  return docs;
};

// 2. 加载PDF文件
const loadPDFFile = async (filePath: string) => {
  console.log("📄 加载PDF文件...");
  const loader = new PDFLoader(filePath);
  const docs: any = await loader.load();
  console.log(`加载了 ${docs.length} 个文档`);
  console.log(`内容预览: ${docs[0].pageContent.slice(0, 100)}...`);
  console.log(`元数据:`, docs[0].metadata);
  return docs;
};

// 3. 加载目录下的所有文件
const loadDirectory = async (directoryPath: string) => {
  if (!fs.existsSync(directoryPath)) {
    console.log("\n📁 docs 目录不存在，跳过批量加载");
    return;
  }
  console.log("📂 加载目录下的所有文件...");
  const loader = new DirectoryLoader(directoryPath, {
    ".txt": (path) => new TextLoader(path),
    ".pdf": (path) => new PDFLoader(path),
  });
  const docs: any = await loader.load();
  console.log(`加载了 ${docs.length} 个文档`);
  docs.forEach((doc:any, i:number) => {
    console.log(`  ${i+1}. ${doc.metadata.source} - ${doc.pageContent.length} 字符`);
  });
};

const main = async () => {
  await loadTextFile(getFilePath("ai.txt"));
  // await loadPDFFile(getFilePath("ai.pdf"));
  // await loadDirectory(getFilePath());
};

main();
