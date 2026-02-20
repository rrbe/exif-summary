import { FieldStatistics } from "./statistics";

interface ChartMeta {
  totalFiles: number;
  directoryPath: string;
}

type ChartType = "bar-vertical" | "bar-horizontal" | "doughnut";

interface ChartConfig {
  label: string;
  type: ChartType;
  sortFn: (a: [string, number], b: [string, number]) => number;
}

// --- 数值解析工具 ---

function parseISO(key: string): number {
  return parseInt(key) || 0;
}

function parseFNumber(key: string): number {
  return parseFloat(key.replace("f/", "")) || 0;
}

function parseShutterSpeed(key: string): number {
  // "1/125s" → 0.008, "2s" → 2
  const s = key.replace("s", "");
  if (s.includes("/")) {
    const [num, den] = s.split("/");
    return (parseInt(num) || 0) / (parseInt(den) || 1);
  }
  return parseFloat(s) || 0;
}

function parseFocalLength(key: string): number {
  return parseInt(key) || 0;
}

function parseExposureComp(key: string): number {
  if (key === "0") return 0;
  const sign = key.startsWith("-") ? -1 : 1;
  const body = key.replace(/^[+-]/, "");
  const parts = body.split(" ");
  let value = 0;
  for (const p of parts) {
    if (p.includes("/")) {
      const [num, den] = p.split("/");
      value += (parseInt(num) || 0) / (parseInt(den) || 1);
    } else {
      value += parseInt(p) || 0;
    }
  }
  return sign * value;
}

function numericAsc(parseFn: (k: string) => number) {
  return (a: [string, number], b: [string, number]) => parseFn(a[0]) - parseFn(b[0]);
}

function numericDesc(parseFn: (k: string) => number) {
  return (a: [string, number], b: [string, number]) => parseFn(b[0]) - parseFn(a[0]);
}

function countDesc(a: [string, number], b: [string, number]) {
  return b[1] - a[1];
}

const TIME_ORDER = ["凌晨 (0:00-6:00)", "上午 (6:00-12:00)", "下午 (12:00-18:00)", "晚上 (18:00-24:00)"];

function timeOfDaySort(a: [string, number], b: [string, number]) {
  return TIME_ORDER.indexOf(a[0]) - TIME_ORDER.indexOf(b[0]);
}

// --- 每个统计项的图表配置 ---

const CHART_CONFIGS: Record<string, ChartConfig> = {
  "ISO 分布": { label: "ISO 分布", type: "bar-vertical", sortFn: numericAsc(parseISO) },
  "光圈分布": { label: "光圈分布", type: "bar-vertical", sortFn: numericAsc(parseFNumber) },
  "快门速度分布": { label: "快门速度分布", type: "bar-horizontal", sortFn: numericDesc(parseShutterSpeed) },
  "焦段分布": { label: "焦段分布", type: "bar-horizontal", sortFn: numericAsc(parseFocalLength) },
  "曝光补偿分布": { label: "曝光补偿分布", type: "bar-vertical", sortFn: numericAsc(parseExposureComp) },
  "拍摄时段分布": { label: "拍摄时段分布", type: "doughnut", sortFn: timeOfDaySort },
  "镜头型号分布": { label: "镜头型号分布", type: "doughnut", sortFn: countDesc },
  "相机型号分布": { label: "相机型号分布", type: "doughnut", sortFn: countDesc },
  "相机品牌分布": { label: "相机品牌分布", type: "doughnut", sortFn: countDesc },
};

// --- 调色板 ---

const BAR_COLOR = "rgba(59, 130, 246, 0.7)";
const BAR_BORDER = "rgba(59, 130, 246, 1)";

const DOUGHNUT_COLORS = [
  "rgba(59, 130, 246, 0.7)",
  "rgba(245, 158, 11, 0.7)",
  "rgba(16, 185, 129, 0.7)",
  "rgba(239, 68, 68, 0.7)",
  "rgba(139, 92, 246, 0.7)",
  "rgba(236, 72, 153, 0.7)",
  "rgba(14, 165, 233, 0.7)",
  "rgba(168, 162, 158, 0.7)",
  "rgba(34, 197, 94, 0.7)",
  "rgba(251, 146, 60, 0.7)",
];

const DOUGHNUT_BORDERS = DOUGHNUT_COLORS.map((c) => c.replace("0.7)", "1)"));

// --- 分组 ---

const GROUPS = [
  { title: "曝光三要素", labels: ["ISO 分布", "光圈分布", "快门速度分布"] },
  { title: "拍摄参数", labels: ["焦段分布", "曝光补偿分布", "拍摄时段分布", "镜头型号分布"] },
  { title: "相机信息", labels: ["相机型号分布", "相机品牌分布"] },
];

// --- 主函数 ---

export function formatHtml(
  stats: FieldStatistics[],
  meta: ChartMeta
): string {
  const statsMap = new Map(stats.map((s) => [s.label, s]));

  const chartsHtml: string[] = [];
  let chartIndex = 0;

  for (const group of GROUPS) {
    const groupCharts: string[] = [];

    for (const label of group.labels) {
      const stat = statsMap.get(label);
      if (!stat || Object.keys(stat.counts).length === 0) continue;

      const config = CHART_CONFIGS[label];
      if (!config) continue;

      const entries = Object.entries(stat.counts).sort(config.sortFn);
      const labels = entries.map(([k]) => k);
      const data = entries.map(([, v]) => v);
      const total = data.reduce((a, b) => a + b, 0);
      const id = `chart-${chartIndex++}`;

      if (config.type === "bar-vertical") {
        groupCharts.push(renderBarVertical(id, label, labels, data));
      } else if (config.type === "bar-horizontal") {
        const height = Math.max(300, entries.length * 28);
        groupCharts.push(renderBarHorizontal(id, label, labels, data, height));
      } else {
        groupCharts.push(renderDoughnut(id, label, labels, data, total));
      }
    }

    if (groupCharts.length > 0) {
      chartsHtml.push(`<h2 class="group-title">${group.title}</h2>`);
      chartsHtml.push(`<div class="chart-grid">${groupCharts.join("\n")}</div>`);
    }
  }

  return buildPage(meta, chartsHtml.join("\n"));
}

// --- 图表渲染 ---

function renderBarVertical(id: string, title: string, labels: string[], data: number[]): string {
  return `<div class="card">
  <h3>${title}</h3>
  <div class="chart-container"><canvas id="${id}"></canvas></div>
  <script>
    new Chart(document.getElementById('${id}'), {
      type: 'bar',
      data: {
        labels: ${JSON.stringify(labels)},
        datasets: [{
          data: ${JSON.stringify(data)},
          backgroundColor: '${BAR_COLOR}',
          borderColor: '${BAR_BORDER}',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 } }
        }
      }
    });
  </script>
</div>`;
}

function renderBarHorizontal(id: string, title: string, labels: string[], data: number[], height: number): string {
  return `<div class="card">
  <h3>${title}</h3>
  <div class="chart-container" style="height:${height}px"><canvas id="${id}"></canvas></div>
  <script>
    new Chart(document.getElementById('${id}'), {
      type: 'bar',
      data: {
        labels: ${JSON.stringify(labels)},
        datasets: [{
          data: ${JSON.stringify(data)},
          backgroundColor: '${BAR_COLOR}',
          borderColor: '${BAR_BORDER}',
          borderWidth: 1
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0 } }
        }
      }
    });
  </script>
</div>`;
}

function renderDoughnut(id: string, title: string, labels: string[], data: number[], total: number): string {
  const colors = labels.map((_, i) => DOUGHNUT_COLORS[i % DOUGHNUT_COLORS.length]);
  const borders = labels.map((_, i) => DOUGHNUT_BORDERS[i % DOUGHNUT_BORDERS.length]);

  return `<div class="card">
  <h3>${title}</h3>
  <div class="chart-container"><canvas id="${id}"></canvas></div>
  <script>
    new Chart(document.getElementById('${id}'), {
      type: 'doughnut',
      data: {
        labels: ${JSON.stringify(labels)},
        datasets: [{
          data: ${JSON.stringify(data)},
          backgroundColor: ${JSON.stringify(colors)},
          borderColor: ${JSON.stringify(borders)},
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { position: 'right' },
          tooltip: {
            callbacks: {
              label: function(ctx) {
                const pct = ((ctx.parsed / ${total}) * 100).toFixed(1);
                return ctx.label + ': ' + ctx.parsed + ' (' + pct + '%)';
              }
            }
          }
        }
      },
      plugins: [{
        id: 'centerText',
        beforeDraw(chart) {
          const { width, height, ctx: c } = chart;
          c.save();
          const fontSize = Math.min(width, height) / 8;
          c.font = fontSize + 'px sans-serif';
          c.fillStyle = '#374151';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const meta = chart.getDatasetMeta(0);
          const xCenter = (meta.data[0]?.x ?? width / 2);
          const yCenter = (meta.data[0]?.y ?? height / 2);
          c.fillText('${total}', xCenter, yCenter);
          c.restore();
        }
      }]
    });
  </script>
</div>`;
}

// --- HTML 页面 ---

function buildPage(meta: ChartMeta, chartsContent: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EXIF 统计报告 — ${escapeHtml(meta.directoryPath)}</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f3f4f6;
      color: #1f2937;
      padding: 24px;
    }
    .header {
      text-align: center;
      margin-bottom: 32px;
    }
    .header h1 {
      font-size: 24px;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .header p {
      font-size: 14px;
      color: #6b7280;
    }
    .group-title {
      font-size: 18px;
      font-weight: 600;
      margin: 24px 0 12px;
      padding-left: 4px;
      border-left: 4px solid #3b82f6;
      padding-left: 12px;
    }
    .chart-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
      gap: 20px;
      margin-bottom: 16px;
    }
    .card {
      background: #fff;
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06);
    }
    .card h3 {
      font-size: 15px;
      font-weight: 600;
      margin-bottom: 12px;
      color: #374151;
    }
    .chart-container {
      position: relative;
      width: 100%;
    }
    .footer {
      text-align: center;
      margin-top: 32px;
      font-size: 12px;
      color: #9ca3af;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>EXIF 统计报告</h1>
    <p>目录：${escapeHtml(meta.directoryPath)} · 共 ${meta.totalFiles} 个文件</p>
  </div>
  ${chartsContent}
  <div class="footer">由 exif-summary 生成</div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
