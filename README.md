# exif-summary

递归扫描目录中的 JPEG 图片，统计并输出 EXIF 信息分布。

### 统计项

1. **曝光三要素**：ISO、光圈（f/值）、快门速度（1/Xs）
2. **拍摄参数**：焦段（mm）、曝光补偿（EV）、拍摄时段（凌晨/上午/下午/晚上）、镜头型号
3. **相机信息**：相机型号、相机品牌

## 使用

```bash
# 开发运行（终端文本输出）
bun run src/index.ts /path/to/photos

# 生成 HTML 图表报告
bun run src/index.ts /path/to/photos --html  # => ./exif-summary.html

# 打包成独立二进制
pnpm run build
./exif-summary /path/to/photos
./exif-summary /path/to/photos --html
```

## 输出示例

### 终端输出

```
发现 320 个图片文件
完成批次 1/4

成功处理了 318 个文件

EXIF 统计信息：

ISO 分布：
  400   85
  800   72
  200   61

光圈分布：
  f/2.8   120
  f/4      98

相机型号分布：
  ILCE-7M3       120
  Canon EOS R5    98
```

### HTML 报告（`--html`）

生成自包含的 `exif-summary.html` 文件，使用 Chart.js 渲染交互式图表：

- 柱状图：ISO、光圈、快门速度、焦段、曝光补偿（按数值排序）
- 环形图：拍摄时段、镜头型号、相机型号、相机品牌（显示占比）
- 响应式布局，按分组展示

## 项目结构

```
src/
├── index.ts          # CLI 入口，支持 --html 参数
├── scanner.ts        # 递归目录扫描
├── exif-reader.ts    # 单文件 EXIF 读取
├── statistics.ts     # 统计聚合
├── formatter.ts      # 表格格式化输出
└── html-formatter.ts # HTML 图表报告生成
```
