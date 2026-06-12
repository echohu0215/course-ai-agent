// vector-store/pinecone-store.ts
import crypto from "node:crypto";
import { Document } from "@langchain/core/documents";

export class PineconeVectorStoreService {
  constructor(
    private embedding: any,
    private pineconeIndex: any,
  ) {}
  /**
   * 写入文档
   */
  async addDocuments(docs: Document[]) {
    const vectors = await this.embedding.embedDocuments(
      docs.map((doc) => doc.pageContent),
    );

    const records: any = vectors.map((vector: any, index: number) => {
      // 添加安全检查
      if (!docs[index]) {
        throw new Error(`Document at index ${index} is undefined`);
      }
      const doc = docs[index];
      return {
        id: crypto.randomUUID(),
        values: vector,
        metadata: {
          text: doc.pageContent,
          source: doc.metadata?.source ?? "",
          page: doc.metadata?.page ?? 0,
        },
      };
    });

    await this.pineconeIndex.upsert({ records });

    return records.length;
  }

  /**
   * 相似度检索
   */
  async similaritySearch(query: string, topK = 5) {
    const queryVector = await this.embedding.embedQuery(query);

    const result = await this.pineconeIndex.query({
      vector: queryVector,

      topK,
      includeValues: true,
      includeMetadata: true,
    });

    return result.matches;
  }
}
