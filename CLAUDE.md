# CLAUDE.md

## Project Overview

exif-summary — CLI 工具，递归扫描目录中的 JPEG 图片，统计并输出 EXIF 信息分布。

### 统计项（按优先级排列）

1. **曝光三要素**：ISO、光圈（f/值）、快门速度（1/Xs）
2. **拍摄参数**：焦段（mm）、曝光补偿、拍摄时段（凌晨/上午/下午/晚上）、镜头型号
3. **相机信息**：相机型号、相机品牌

## Tech Stack

- **Runtime**: Bun
- **Language**: TypeScript (strict mode)
- **Package Manager**: pnpm
- **EXIF 解析**: ts-exif-parser
- **打包**: `bun build --compile` 生成独立二进制
- **图表**: Chart.js 4（通过 jsdelivr CDN 加载，不增加 npm 依赖）

## Project Structure

```
src/
├── index.ts          # CLI 入口，分批并发处理，支持 --html 参数
├── scanner.ts        # 递归目录扫描（目前仅 jpg/jpeg）
├── exif-reader.ts    # 单文件 EXIF 读取（读取前 64KB）
├── statistics.ts     # 统计聚合（按 tag 分组计数，支持自定义 transform 格式化）
├── formatter.ts      # 表格格式化输出（按数量降序）
└── html-formatter.ts # HTML 图表报告生成（Chart.js CDN）
```

## Common Commands

```bash
# 开发运行（终端文本输出）
bun run src/index.ts /path/to/photos

# 开发运行（生成 HTML 图表报告）
bun run src/index.ts /path/to/photos --html  # => ./exif-summary.html

# 打包成独立二进制
pnpm run build        # => ./exif-summary

# 类型检查
pnpm run typecheck    # tsc --noEmit

# 安装依赖
pnpm install
```

## Code Conventions

- 使用 Node.js 内置模块时带 `node:` 前缀（如 `node:fs/promises`, `node:path`）
- 用户界面文案使用中文
- 模块职责单一：扫描、读取、统计、格式化各自独立
- 使用 `Promise.all` 进行并发处理，分批控制并发量（默认 100）

## Working Rules

- 完成重大功能变更后，同步更新本文件（CLAUDE.md），保持项目结构、命令、约定等信息与代码一致
