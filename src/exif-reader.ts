import { ExifParserFactory, ExifTags } from "ts-exif-parser";
import fs from "node:fs/promises";

export interface ExifResult {
  filePath: string;
  exif?: {
    tags?: ExifTags;
  };
  error?: Error;
}

export async function readExifData(filePath: string): Promise<ExifResult> {
  try {
    const fileHandle = await fs.open(filePath, "r");

    // 前 64KB 足够包含 EXIF 数据
    const bufferSize = 65536;
    const buffer = Buffer.alloc(bufferSize);

    const { bytesRead } = await fileHandle.read(buffer, 0, bufferSize, 0);
    const actualBuffer =
      bytesRead < bufferSize ? buffer.subarray(0, bytesRead) : buffer;

    await fileHandle.close();

    const result = ExifParserFactory.create(actualBuffer).parse();
    return { filePath, exif: result };
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error);
    return { filePath, error: error as Error };
  }
}
