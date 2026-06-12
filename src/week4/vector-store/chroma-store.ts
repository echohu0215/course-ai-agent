import { Chroma } from "@langchain/community/vectorstores/chroma";

import { embedding } from "../embeddings/embedding";

export async function getStore() {
  return Chroma.fromExistingCollection(embedding, {
    collectionName: "knowledge",
    url: "http://localhost:8000",
  });
}
