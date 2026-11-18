import { cloneDeep } from "lodash-es";
import { getPicUrl } from "@/common/utils/function";

function getLayer3dData(data: Array<any>, style: any): Array<any> {
    style.symbolUrl && (style.symbolUrl = getPicUrl(style.symbolUrl));
    data = data.map((d: any) => {
        let tempStyle = cloneDeep(style);
        let text = JSON.parse(JSON.stringify(d));
        let fileds = tempStyle.text.split(".");
        for (let t = 1; t < fileds.length; t++) {
            text = text[fileds[t]];
        }
        if (text) {
            tempStyle.text = text;
        }
        return {
            ...d,
            ...tempStyle
        };
    });
    return data;
}

function getToolsStyle(config: any): any {
    let style: any = {};
    ["search", "menu", "tool", "weather"].forEach(item => {
        let singleItem = config?.[item] || {};
        style[item] = {
            top: singleItem?.y + "px",
            left: singleItem?.x + "px",
            width: (singleItem?.width || singleItem?.w) + "px",
            height: (singleItem?.height || singleItem?.h) + "px",
            zIndex: singleItem?.level,
            style: singleItem?.style,
            visible: singleItem?.visible || false
        };
    });
    return style;
}

export { getLayer3dData, getToolsStyle };
