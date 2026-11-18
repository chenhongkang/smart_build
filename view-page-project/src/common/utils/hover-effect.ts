import { getPicUrl } from "./function";

export interface HoverEffectBinding {
    className: Record<string, boolean>;
    style: Record<string, string>;
}

const BORDER_LINES = ["solid", "dashed", "dotted"];
const BORDER_STYLES = ["borderNormal", "borderGradient"];
const GRADIENT_DIRECTIONS = ["180deg", "90deg"];
const BACKGROUND_STYLES = ["bgNormal", "bgGradient", "bgImg"];
const IMAGE_SOURCES = ["upload", "onlineUrl"];
const IMAGE_FITS = ["cover", "contain", ""];

function emptyBinding(): HoverEffectBinding {
    return { className: {}, style: {} };
}

function enumValue(value: any, options: string[], fallback: string) {
    return options.includes(value) ? value : fallback;
}

function numberValue(value: any, fallback: number) {
    if (value === null || value === "" || typeof value === "boolean") return fallback;
    const result = Number(value);
    return Number.isFinite(result) ? Math.max(0, result) : fallback;
}

function stringValue(value: any, fallback: string) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function escapeCssUrl(value: string) {
    return value
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/[\r\n]+/g, "");
}

function getBackground(hover: any) {
    const backgroundStyle = enumValue(hover.chooseBgColor, BACKGROUND_STYLES, "bgNormal");
    if (backgroundStyle === "bgGradient") {
        const start = stringValue(hover.bgGradientStart, "#00EAEE1A");
        const end = stringValue(hover.bgGradientEnd, "#9E2EC01A");
        return { value: `linear-gradient(180deg, ${start}, ${end})`, size: "auto" };
    }
    if (backgroundStyle === "bgImg") {
        const source = enumValue(hover.bgImageSource, IMAGE_SOURCES, "upload");
        const imageUrl = stringValue(source === "onlineUrl" ? hover.onlineUrl : hover.imageUrl, "");
        const fit = enumValue(hover.fit, IMAGE_FITS, "cover");
        if (!imageUrl) return { value: "transparent", size: fit || "auto" };
        try {
            return { value: `url("${escapeCssUrl(getPicUrl(imageUrl))}")`, size: fit || "auto" };
        } catch (error) {
            return { value: "transparent", size: fit || "auto" };
        }
    }
    const color = stringValue(hover.bgColor, "#00EAEE0F");
    return { value: `linear-gradient(${color}, ${color})`, size: "auto" };
}

export function getHoverEffectBinding(hover: any): HoverEffectBinding {
    if (!hover || hover.show !== true) return emptyBinding();

    const hasBorder = hover.showBorder === "borderShow";
    const hasBackground = hover.showBackground === "bgShow";
    const borderStyle = enumValue(hover.borderStyle, BORDER_STYLES, "borderNormal");
    const isGradientBorder = hasBorder && borderStyle === "borderGradient";
    const className: Record<string, boolean> = {
        "hover-effect-enabled": true,
        "hover-effect-border-gradient": isGradientBorder
    };
    const style: Record<string, string> = {
        "--hover-effect-margin-top": `${numberValue(hover.marginTop, 0)}px`,
        "--hover-effect-margin-right": `${numberValue(hover.marginRight, 0)}px`,
        "--hover-effect-margin-bottom": `${numberValue(hover.marginBottom, 0)}px`,
        "--hover-effect-margin-left": `${numberValue(hover.marginLeft, 0)}px`
    };

    if (hasBorder) {
        const direction = enumValue(hover.gradientDirection, GRADIENT_DIRECTIONS, "180deg");
        const gradientStart = stringValue(hover.borderGradientStart, "#00FFFF");
        const gradientEnd = stringValue(hover.borderGradientEnd, "#00C1FF");
        style["--hover-effect-border-width"] = `${numberValue(hover.width, 1)}px`;
        style["--hover-effect-border-radius"] = `${numberValue(hover.borderRadius, 0)}px`;
        style["--hover-effect-border-style"] = enumValue(hover.lineshape, BORDER_LINES, "solid");
        style["--hover-effect-border-color"] = stringValue(hover.borderColor, "#00FFFF");
        style["--hover-effect-border-gradient"] = `linear-gradient(${direction}, ${gradientStart}, ${gradientEnd})`;
    }

    if (hasBackground) {
        const background = getBackground(hover);
        style["--hover-effect-background"] = background.value;
        style["--hover-effect-background-size"] = background.size;
    }

    return { className, style };
}
