import fs from "fs/promises";
import path from "path";
import { BaseLoader, Document } from "./types";

// 文本加载器
export class TextLoader implements BaseLoader {
  constructor(private filePath: string) {}

  async load(): Promise<Document[]> {
    const content = await fs.readFile(this.filePath, "utf-8");

    return [
      {
        pageContent: content,
        metadata: {
          source: this.filePath,
        },
      },
    ];
  }
}

type LoaderFactory = (filePath: string) => BaseLoader;

type LoaderMap = Record<string, LoaderFactory>;

// 文件夹加载器
export class DirectoryLoader {
  constructor(
    private directoryPath: string,
    private loaders: LoaderMap,
  ) {}

  // 并发加载
  async load(): Promise<Document[]> {
    const files = await this.getFiles(this.directoryPath);

    const tasks = files
      .filter((file) => {
        const ext = path.extname(file);

        return !!this.loaders[ext];
      })
      .map(async (file) => {
        try {
          const ext = path.extname(file);
          const createLoader:any = this.loaders[ext];
          const loader = createLoader(file);

          return await loader.load();
        } catch {
          return [];
        }
      });

    const results = await Promise.all(tasks);

    return results.flat();
  }

  private async getFiles(dir: string): Promise<string[]> {
    const entries = await fs.readdir(dir, {
      withFileTypes: true,
    });

    const files: string[] = [];

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        files.push(...(await this.getFiles(fullPath)));
      } else {
        files.push(fullPath);
      }
    }

    return files;
  }
}
