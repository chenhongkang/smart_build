function rgbToRgbArray(color: any) {
    if (!color || typeof color !== "string" || (typeof color == "string" && color.indexOf("rgb") == -1)) return color;

    let r, g, b, a;
    const rgbaAttr = color.match(/[\d.]+/g);
    if (rgbaAttr && rgbaAttr.length >= 3) {
        r = parseInt(rgbaAttr[0]);
        g = parseInt(rgbaAttr[1]);
        b = parseInt(rgbaAttr[2]);
        if (rgbaAttr.length > 3) a = parseFloat(rgbaAttr[3]);
        else a = 1;
    }
    return [r, g, b, a];
}

export function interpolateColor(startColor: any, endColor: any, count: number) {
    if (count < 2) return [startColor, endColor];

    const start = rgbToRgbArray(startColor);
    const end = rgbToRgbArray(endColor);
    const end0 = end[0];
    const end1 = end[1];
    const end2 = end[2];
    const end3 = end[3];
    const start0 = start[0];
    const start1 = start[1];
    const start2 = start[2];
    const start3 = start[3];

    const r = end0 - start0;
    const g = end1 - start1;
    const b = end2 - start2;
    const opacity = end3 - start3;
    const step = 1.0 / count;
    const colors = [startColor];
    const _count = count - 1;
    for (let i = 1; i < _count; i++) {
        const interval = step * i;
        colors.push([Math.round(start0 + interval * r), Math.round(start1 + interval * g), Math.round(start2 + interval * b), start3 + interval * opacity]);
    }
    colors.push(endColor);
    return colors;
}
