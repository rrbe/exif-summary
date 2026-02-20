import { ExifResult } from "./exif-reader";

export interface FieldStatistics {
  label: string;
  counts: Record<string, number>;
}

interface FieldConfig {
  tag: string;
  label: string;
  transform?: (value: unknown) => string | null;
}

function formatExposureTime(value: unknown): string | null {
  const t = Number(value);
  if (isNaN(t) || t <= 0) return null;
  if (t >= 1) return `${t}s`;
  const denominator = Math.round(1 / t);
  return `1/${denominator}s`;
}

function formatFNumber(value: unknown): string | null {
  const f = Number(value);
  if (isNaN(f) || f <= 0) return null;
  return `f/${f}`;
}

function formatFocalLength(value: unknown): string | null {
  const mm = Number(value);
  if (isNaN(mm) || mm <= 0) return null;
  return `${Math.round(mm)}mm`;
}

function formatExposureCompensation(value: unknown): string | null {
  const v = Number(value);
  if (isNaN(v)) return null;
  // 对齐到 1/3 档
  const rounded = Math.round(v * 3) / 3;
  if (rounded === 0) return "0";
  const sign = rounded > 0 ? "+" : "-";
  const abs = Math.abs(rounded);
  const whole = Math.floor(abs);
  const frac = Math.round((abs - whole) * 3); // 0, 1, 2
  const fracStr = frac === 0 ? "" : frac === 1 ? "1/3" : "2/3";
  if (whole === 0) return `${sign}${fracStr}`;
  if (frac === 0) return `${sign}${whole}`;
  return `${sign}${whole} ${fracStr}`;
}

function formatTimeOfDay(value: unknown): string | null {
  const timestamp = Number(value);
  if (isNaN(timestamp)) return null;
  const date = new Date(timestamp * 1000);
  // EXIF 日期不含时区，ts-exif-parser 按 UTC 解析，用 getUTCHours 保留原始小时
  const hour = date.getUTCHours();
  if (hour >= 6 && hour < 12) return "上午 (6:00-12:00)";
  if (hour >= 12 && hour < 18) return "下午 (12:00-18:00)";
  if (hour >= 18) return "晚上 (18:00-24:00)";
  return "凌晨 (0:00-6:00)";
}

const DEFAULT_FIELDS: FieldConfig[] = [
  // 曝光三要素（最重要）
  { tag: "ISO", label: "ISO 分布" },
  { tag: "FNumber", label: "光圈分布", transform: formatFNumber },
  { tag: "ExposureTime", label: "快门速度分布", transform: formatExposureTime },
  // 拍摄参数
  { tag: "FocalLength", label: "焦段分布", transform: formatFocalLength },
  { tag: "ExposureCompensation", label: "曝光补偿分布", transform: formatExposureCompensation },
  { tag: "DateTimeOriginal", label: "拍摄时段分布", transform: formatTimeOfDay },
  { tag: "LensModel", label: "镜头型号分布" },
  // 相机信息（次要）
  { tag: "Model", label: "相机型号分布" },
  { tag: "Make", label: "相机品牌分布" },
];

export function collectStatistics(
  results: ExifResult[],
  fields: FieldConfig[] = DEFAULT_FIELDS
): FieldStatistics[] {
  return fields.map(({ tag, label, transform }) => {
    const counts: Record<string, number> = {};
    for (const result of results) {
      const value = result.exif?.tags?.[tag as keyof typeof result.exif.tags];
      if (value != null) {
        const key = transform ? transform(value) : String(value);
        if (key != null) {
          counts[key] = (counts[key] || 0) + 1;
        }
      }
    }
    return { label, counts };
  });
}
