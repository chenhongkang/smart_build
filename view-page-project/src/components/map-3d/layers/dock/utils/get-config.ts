export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, keySetting, developer } = reduceConfig(config.configuration);
    const { lonKey, latKey, rangeKey, emerKey, idKey, progressKey, styleKey } = keySetting;
    const { styleMapping, advSettings, useImageryEffectType: enabledNewEffect, imageryEffectSettings } = developer.code;
    const basicOptions = {
        layerName: "",
        dataSettings: {
            data: [],
            lonKey,
            latKey,
            rangeKey,
            emerKey,
            progressKey,
            idKey,
            styleKey
        },
        styleMapping,
        advSettings: {
            clickEnabled: advSettings?.clickEnabled || false,
            clickCallBack: undefined,
            loadCallBack: undefined
        }
    };
    const options = {
        dataSettings: {
            data: [],
            lonKey,
            latKey,
            rangeKey,
            emerKey
        },
        styleMapping: {
            default: {
                ringSettings: imageryEffectSettings?.ringSettings,
                handsSettings: imageryEffectSettings?.handsSettings
            }
        },
        advSettings: imageryEffectSettings?.advSettings
    };
    const useImageryEffectType = !!enabledNewEffect;
    return { layer, basicOptions, useImageryEffectType, options };
}
