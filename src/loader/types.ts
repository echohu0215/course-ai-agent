export interface Document {
  pageContent: string;
  metadata?: Record<string, any>;
}

export interface BaseLoader {
  load(): Promise<Document[]>;
}