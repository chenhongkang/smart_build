import { cloneDeep, forEach, get, set, find, map, isString, isPlainObject, isUndefined } from "lodash-es";

import { getFunction, reduceConfig } from "./function";

function getMappingFnConfig(mappingFnStringify: string) {
    let data;
    try {
        data = getFunction(mappingFnStringify)();
    } catch (err) {
        console.error("组件升级函数执行错误", err, mappingFnStringify);
    }
    return data;
}

function getMappingValue(data: any, mappingItem: any) {
    const { key, mapping } = mappingItem || {};
    const parseValue = Array.isArray(key)
        ? key.reduce((acc, cur) => {
              return acc.push(get(data, cur));
          }, [])
        : get(data, key);

    let value;
    if (Array.isArray(key) || isString(mapping)) {
        try {
            value = getFunction(mapping)(parseValue);
        } catch (err) {
            console.error("组件升级函数执行错误", err, mapping);
        }
    } else if (isPlainObject(mapping)) {
        value = mapping[parseValue];
    } else if (isUndefined(mapping)) {
        value = parseValue;
    }
    return value;
}

function versionToCount(version: string) {
    return version
        .replace("v", "")
        .split(".")
        .reduceRight((sum, cur, idx, arr) => {
            const pow = (arr.length - 1 - idx) * 3;
            return sum + Number(cur) * Math.pow(10, pow);
        }, 0);
}

function getMappingData(setting: any, upgradeMapping: any[]) {
    const version = setting.base.version;
    const mappingList = upgradeMapping
        .filter(item => versionToCount(item.version) > versionToCount(version))
        .sort((a, b) => versionToCount(a.version) - versionToCount(b.version))
        .map(item => item.value);

    let data = reduceConfig(setting.configuration);
    forEach(mappingList, mappingItem => {
        if (isString(mappingItem)) {
            data = getMappingFnConfig(mappingItem);
        } else if (isPlainObject(mappingItem)) {
            for (const [key, value] of Object.entries(mappingItem)) {
                const mappingValue = getMappingValue(data, value);
                if (isUndefined(mappingValue)) {
                    throw new Error(`组件升级失败，获取"${key}"映射结果异常：${JSON.stringify(mappingItem)}`);
                }
                set(data, key, mappingValue);
            }
        }
    });
    return data;
}

function filterDecorativeType(type: string) {
    const decorativeTypeList = ["w-label", "w-line"];
    return !decorativeTypeList.includes(type);
}

export function getMappingConfiguration(oldSetting: any, newSetting: any) {
    const upgradeMapping = newSetting.upgradeMapping;
    if (!Array.isArray(upgradeMapping) || upgradeMapping.length === 0) return;
    const mappingData = getMappingData(oldSetting, upgradeMapping);

    return map(newSetting.configuration, item => {
        const newItem = find(oldSetting.configuration, ["name", item.name]);

        item.value = map(item.value, son => {
            const newSon = newItem && find(newItem.value, ["name", son.name]);
            if (newSon && newSon.type === son.type && Object.prototype.toString.call(newSon.value) === Object.prototype.toString.call(son.value)) {
                son.value = cloneDeep(newSon.value);
            } else if (filterDecorativeType(son.type)) {
                const name = `${item.name}.${son.name}`;
                const mappingValue = get(mappingData, name);
                if (isUndefined(mappingValue)) {
                    console.info(`新版本组件的${name}属性在老版本中不存在！`);
                } else {
                    son.value = cloneDeep(mappingValue);
                }
            }
            return son;
        });
        return item;
    });
}
