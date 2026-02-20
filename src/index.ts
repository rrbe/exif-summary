import fs from "node:fs/promises";
import path from "node:path";
import { scanDirectory } from "./scanner";
import { readExifData } from "./exif-reader";
import { collectStatistics } from "./statistics";
import { formatStatistics } from "./formatter";
import { formatHtml } from "./html-formatter";

interface CliArgs {
  directoryPath: string;
  html: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args = argv.slice(2);
  let html = false;
  let directoryPath = "";

  for (const arg of args) {
    if (arg === "--html") {
      html = true;
    } else if (!arg.startsWith("-")) {
      directoryPath = arg;
    }
  }

  return { directoryPath, html };
}

async function main() {
  const { directoryPath, html } = parseArgs(process.argv);

  if (!directoryPath) {
    console.error("请提供一个目录路径，例如: exif-summary ./images");
    process.exit(1);
  }

  try {
    console.time("处理用时");

    const imageFiles = await scanDirectory(directoryPath);

    if (imageFiles.length === 0) {
      console.log("未发现图片文件");
      return;
    }

    console.log(`发现 ${imageFiles.length} 个图片文件`);

    // 分批并发读取 EXIF
    const concurrency = 100;
    const results = [];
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

    const successResults = results.filter((r) => !r.error);
    console.timeEnd("处理用时");
    console.log(`\n成功处理了 ${successResults.length} 个文件`);

    if (successResults.length > 0) {
      const stats = collectStatistics(successResults);

      if (html) {
        const absoluteDir = path.resolve(directoryPath);
        const htmlContent = formatHtml(stats, {
          totalFiles: successResults.length,
          directoryPath: absoluteDir,
        });
        const outputPath = path.resolve("exif-summary.html");
        await fs.writeFile(outputPath, htmlContent, "utf-8");
        console.log(`\nHTML 报告已生成：file://${outputPath}`);
      } else {
        console.log("\nEXIF 统计信息：");
        console.log(formatStatistics(stats));
      }
    }
  } catch (error) {
    console.error("错误:", error);
  }
}

main().catch(console.error);
