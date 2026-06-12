import { Chroma } from "@langchain/community/vectorstores/chroma";

import { embedding } from "../embeddings/embedding";

export async function searchDocs(query: string) {
  const store = await Chroma.fromExistingCollection(embedding, {
    collectionName: "knowledge",

    url: "http://localhost:8000",
  });

  const docs = await store.similaritySearch(query, 5);

  if (!docs.length) {
    console.log("未检索到结果");

    return;
  }

  docs.forEach((doc, index) => {
    console.log(`\nTop ${index + 1}`);

    console.log(`来源: ${doc.metadata.filename}`);

    console.log(`Chunk: ${doc.metadata.chunkId}`);

    console.log(doc.pageContent.slice(0, 300));

    console.log("\n--------------------");
  });
}
