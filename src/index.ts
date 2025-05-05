import { ExifParserFactory, ExifTags } from "ts-exif-parser";
import fs from "node:fs/promises";
import * as path from "node:path";

interface ExifResult {
  filePath: string;
  exif?: {
    tags?: ExifTags;
  };
  error?: any;
}

async function readExifData(filePath: string): Promise<ExifResult> {
  try {
    // 只打开文件而不是读取整个文件
    const fileHandle = await fs.open(filePath, "r");

    // 分配一个缓冲区，通常前64KB足够包含EXIF数据
    const bufferSize = 65536; // 64KB
    const buffer = Buffer.alloc(bufferSize);

    // 只读取文件的前部分
    const { bytesRead } = await fileHandle.read(buffer, 0, bufferSize, 0);
    // 调整为实际读取的大小
    const actualBuffer =
      bytesRead < bufferSize ? buffer.subarray(0, bytesRead) : buffer;

    await fileHandle.close();

    const result = ExifParserFactory.create(actualBuffer).parse();
    return { filePath, exif: result };
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error);
    return { filePath, error };
  }
}

async function processDirectory(
  dirPath: string,
  concurrency = 100
): Promise<ExifResult[]> {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  const files = entries.filter((entry) => entry.isFile());
  const directories = entries.filter((entry) => entry.isDirectory());

  // TODO: png/tiff/heic/webp/raw/arw/cr2/dng 等
  const imageFiles = files
    .filter((file) => /\.(jpg|jpeg)$/i.test(file.name))
    .map((file) => path.join(dirPath, file.name));

  let results = [];
  if (imageFiles.length > 0) {
    console.log(`\n处理目录: ${dirPath}`);
    console.log(`发现 ${imageFiles.length} 个图片文件`);

    // 分批处理文件
    for (let i = 0; i < imageFiles.length; i += concurrency) {
      const batch = imageFiles.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map((file) => readExifData(file))
      );
      results.push(...batchResults);
      console.log(
        `完成批次 ${Math.floor(i / concurrency) + 1}/${Math.ceil(
          imageFiles.length / concurrency
        )}`
      );
    }
  }

  // 递归处理子目录
  for (const dir of directories) {
    const subDirResults = await processDirectory(
      path.join(dirPath, dir.name),
      concurrency
    );
    results.push(...subDirResults);
  }

  return results.filter((result) => !result.error);
}

async function main() {
  const directoryPath = process.argv[2] || "./images";

  if (!directoryPath) {
    console.error("请提供一个目录路径");
    process.exit(1);
  }

  try {
    console.time("处理用时");
    const exifResults = await processDirectory(directoryPath);
    console.timeEnd("处理用时");

    console.log(`\n成功处理了 ${exifResults.length} 个文件`);

    if (exifResults.length > 0) {
      // 输出所有图片的 EXIF 统计信息，包含：iso分布、快门速度分布、光圈分布、曝光补偿分布、相机型号分布等
      const isoCounts: Record<string, number> = {};
      const shutterSpeedCounts: Record<string, number> = {};
      const apertureCounts: Record<string, number> = {};
      const exposureCompensationCounts: Record<string, number> = {};
      const cameraModelCounts: Record<string, number> = {};
      const cameraMakeCounts: Record<string, number> = {};

      exifResults.forEach((result) => {
        const { exif } = result;
        if (exif && exif.tags) {
          const { tags } = exif;
          if (tags.ISO) {
            isoCounts[tags.ISO] = (isoCounts[tags.ISO] || 0) + 1;
          }
          if (tags.ShutterSpeedValue) {
            shutterSpeedCounts[tags.ShutterSpeedValue] =
              (shutterSpeedCounts[tags.ShutterSpeedValue] || 0) + 1;
          }
          if (tags.ApertureValue) {
            apertureCounts[tags.ApertureValue] =
              (apertureCounts[tags.ApertureValue] || 0) + 1;
          }
          if (tags.ExposureCompensation) {
            exposureCompensationCounts[tags.ExposureCompensation] =
              (exposureCompensationCounts[tags.ExposureCompensation] || 0) + 1;
          }
          if (tags.Make) {
            cameraMakeCounts[tags.Make] =
              (cameraMakeCounts[tags.Make] || 0) + 1;
          }
          if (tags.Model) {
            cameraModelCounts[tags.Model] =
              (cameraModelCounts[tags.Model] || 0) + 1;
          }
        }
      });

      console.log("\nEXIF 统计信息：");
      console.log("ISO 分布：", isoCounts);
      console.log("快门速度分布：", shutterSpeedCounts);
      console.log("光圈分布：", apertureCounts);
      console.log("曝光补偿分布：", exposureCompensationCounts);
      console.log("相机型号分布：", cameraModelCounts);
      console.log("相机品牌分布：", cameraMakeCounts);
    }
  } catch (error) {
    console.error("错误:", error);
  }
}

main().catch(console.error);
