# exif-summary

递归扫描目录中的 JPEG 图片，统计并输出 EXIF 信息分布（ISO、快门、光圈、曝光补偿、相机品牌/型号）。

## 使用

```bash
# 开发运行
bun run src/index.ts /path/to/photos

# 打包成独立二进制
pnpm run build
./exif-summary /path/to/photos
```

## 输出示例

```
发现 320 个图片文件
完成批次 1/4

成功处理了 318 个文件

EXIF 统计信息：

ISO 分布：
  400   85
  800   72
  200   61

相机型号分布：
  ILCE-7M3       120
  Canon EOS R5    98
```

## 项目结构

```
src/
├── index.ts          # CLI 入口
├── scanner.ts        # 递归目录扫描
├── exif-reader.ts    # 单文件 EXIF 读取
├── statistics.ts     # 统计聚合
└── formatter.ts      # 表格格式化输出
```
