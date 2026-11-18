import { isNil } from "lodash-es";

export const drawCommonPoint = (emap: any, opt: { data: any[]; layerParams: any; textOpts: any; effectStyle: any }) => {
    const params: any = opt.layerParams || {};
    const textParams: any = opt.textOpts || {};
    const effectParams: any = opt.effectStyle || {};
    const zoom = params?.zoom || false;
    const clear = params?.clear || false;
    const dataCache = opt.data;
    const options = {
        common: {
            clear,
            zoom,
            mouseClickEnabled: false,
            mouseOverEnabled: false,
            enabledDPViewControl: true,
            angleThreshold: 80,
            ...params
        },
        textStyle: {
            symbolUrl: "",
            ...textParams
        },
        effectStyle: {
            ...effectParams
        }
    };
    const layerName = params.layerName || "xk-drone";
    emap.drawPoints(layerName, dataCache, options);
    if (params.clickCallBack) {
        const eventId = "showMultiObjectCurrentPositionClick" + layerName;
        emap.removeEventBind(eventId);
        emap.bindEvent(eventId, (info: any) => {
            if (params.clickCallBack) {
                params.clickCallBack(info);
            }
        });
    }
};

export const createInnerHtml = (
    emap: any,
    info: { x: number; y: number; offsetLeft?: number; offsetTop?: number; zoom?: boolean },
    cb: (domids: string[][]) => void,
    opt?: { [k: string]: string | number | boolean }
) => {
    const tagName = "xk-info-globe";
    const zoom = info.zoom || false;
    emap.createInnerHtml([{ ...info, id: tagName }], zoom, true, tagName, cb, opt);
};
