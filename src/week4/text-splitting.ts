import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { TextLoader } from "../loader/fileLoader";
import { getFilePath } from "../utils/util";

// 1.加载文本文档
const loadTextFile = async (filePath: string) => {
  console.log("📄 加载文本文件...");
  const loader = new TextLoader(filePath);
  const docs = await loader.load();
  return docs;
};

// 2. 文本分割
const splitText = async () => {
  console.log(" divid text...");
  const docs: any = await loadTextFile(getFilePath("ai.txt"));

  console.log(`原始文档长度: ${docs[0].pageContent.length} 字符`);

  //  策略1: 固定字符分割
  // const splitter = new RecursiveCharacterTextSplitter({
  //   chunkSize: 100,
  //   chunkOverlap: 0,
  // });
  // const chunks:any = await splitter.splitDocuments(docs);
  // console.log(`\n固定分割 (size=100): ${chunks.length} 个块`);
  // for(let i = 0; i < chunks.length; i++) {
  //   console.log(`\n块 ${i + 1}: ${chunks[i].pageContent}`);
  // }

  // 策略2: 带重叠的分割
  // const overlapSplitter = new RecursiveCharacterTextSplitter({
  //   chunkSize: 150,
  //   chunkOverlap: 30,
  // });
  // const overlapChunks: any = await overlapSplitter.splitDocuments(docs);
  // console.log(`重叠分割 (size=150, overlap=30): ${overlapChunks.length} 个块`);
  // for(let i = 0; i < overlapChunks.length; i++) {
  //   console.log(`\n块 ${i + 1}: ${overlapChunks[i].pageContent}`);
  // }

  // 策略3: 语义感知分割（指定分隔符优先级）
  const semanticSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 20,
    separators: ["\n## ", "\n### ", "\n\n", "\n", " ", ""],
  });
  const semanticChunks = await semanticSplitter.splitDocuments(docs);
  console.log(`语义分割 (优先级分隔符): ${semanticChunks.length} 个块`);
  
  // 查看第一个块的示例
  console.log(`\n📦 第一个块预览:`);
  console.log(semanticChunks[0]?.pageContent.slice(0, 150) + "...");

};

splitText()