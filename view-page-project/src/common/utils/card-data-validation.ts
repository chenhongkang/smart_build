export const EXTRACTOR_VALIDATION_MESSAGE = "数据过滤中包含不支持的特殊字符，请删除或替换后再保存！";

export function hasUnsupportedExtractorCharacters(data: { extractorEnable?: boolean; extractor?: string | null }) {
    return typeof data?.extractor === "string" && /[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(data.extractor);
}
