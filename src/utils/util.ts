import path from "path";
export const getFilePath = (fileName?: string, directoryPath?: string) => {
  const dir = directoryPath ?? "src/docs";
  return path.join(process.cwd(), dir, fileName || "");
};