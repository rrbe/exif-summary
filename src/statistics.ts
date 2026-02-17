import { ExifResult } from "./exif-reader";

export interface FieldStatistics {
  label: string;
  counts: Record<string, number>;
}

const DEFAULT_FIELDS: { tag: string; label: string }[] = [
  { tag: "ISO", label: "ISO 分布" },
  { tag: "ShutterSpeedValue", label: "快门速度分布" },
  { tag: "ApertureValue", label: "光圈分布" },
  { tag: "ExposureCompensation", label: "曝光补偿分布" },
  { tag: "Model", label: "相机型号分布" },
  { tag: "Make", label: "相机品牌分布" },
];

export function collectStatistics(
  results: ExifResult[],
  fields: { tag: string; label: string }[] = DEFAULT_FIELDS
): FieldStatistics[] {
  return fields.map(({ tag, label }) => {
    const counts: Record<string, number> = {};
    for (const result of results) {
      const value = result.exif?.tags?.[tag as keyof typeof result.exif.tags];
      if (value != null) {
        const key = String(value);
        counts[key] = (counts[key] || 0) + 1;
      }
    }
    return { label, counts };
  });
}
