import fs from "node:fs/promises";
import * as path from "node:path";

export async function scanDirectory(
  dirPath: string,
  options: { concurrency?: number } = {}
): Promise<string[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  const files = entries.filter((entry) => entry.isFile());
  const directories = entries.filter((entry) => entry.isDirectory());

  // TODO: png/tiff/heic/webp/raw/arw/cr2/dng 等
  const imageFiles = files
    .filter((file) => /\.(jpg|jpeg)$/i.test(file.name))
    .map((file) => path.join(dirPath, file.name));

  // 并发递归处理子目录
  const subDirResults = await Promise.all(
    directories.map((dir) =>
      scanDirectory(path.join(dirPath, dir.name), options)
    )
  );

  return [...imageFiles, ...subDirResults.flat()];
}
