import { JSONPath } from "jsonpath-plus";
import { isPlainObject, isUndefined, merge, isNumber, isArray, isObject, toString, toNumber } from "lodash-es";

export interface DataMapping {
    name: string;
    value: string;
    type: "string" | "boolean" | "number" | string;
    state: "success" | "fail" | "empty";
    __customField__?: boolean;
    __readonly__?: boolean;
}

export function getDataMapping(data: any, dataMapping: DataMapping[]) {
    if (!isPlainObject(data) && !isArray(data)) return data;
    if (!dataMapping || dataMapping.length === 0) return data;
    return dataParsing(data, dataMapping);
}

function dataParsing(data: any, dataMapping: DataMapping[]) {
    let dataMappingResult = initDataMappingResult(dataMapping);
    dataMapping.forEach(item => {
        dataMappingResult = parseMappingData(data, item, dataMappingResult);
    });
    return dataMappingResult;
}

function initDataMappingResult(dataMapping: DataMapping[]) {
    // 正则校验name格式，如果全部匹配则是数组，否则是对象
    const prfixReg = new RegExp("\\[(\\*|\\d+)](?=\\.)");
    const isArray = dataMapping.every(item => prfixReg.test(item.name));
    return isArray ? [] : {};
}

const REG = /^(\$|[A-Za-z0-9_]+)(\[(\*|\d+)\])*\./;

export function transformDataType(value: any, type: DataMapping["type"]) {
    switch (type) {
        case "string":
            return toString(value);
            break;
        case "number":
            return toNumber(value);
            break;
        case "boolean":
            return Boolean(value);
            break;
        case "object":
            return JSON.parse(value || {});
            break;
        default:
            return toString(value);
    }
}
function parseMappingData(data: any, mappingItem: DataMapping, result: any) {
    const { name, value } = mappingItem;
    const key = name.replace(REG, "");

    const parseValue = JSONPath({ path: value, json: data });

    const parsePlainObjectData = (result: any, index?: number) => {
        const value = isUndefined(parseValue?.[index ?? 0]) ? mappingItem.value : parseValue[index ?? 0];
        let obj = isUndefined(index) ? result : result[index] ?? {};

        if (REG.test(key)) {
            const matchKey = key.match(REG)?.[1];
            if (matchKey) {
                // const dataMapping = [{ ...mappingItem, name: key, value: mappingItem.value.replace(REG, "").replace(matchKey, "$") }];
                // const newData = isPlainObject(data) ? data : data[index ?? 0];
                // const matchData = isObject(newData[matchKey]) ? newData[matchKey] : newData;
                const nonPrefixValue = mappingItem.value.replace(REG, "");
                const isObjectFormat = REG.test(nonPrefixValue);
                const currentValue = isObjectFormat ? nonPrefixValue.match(REG)?.[1] || "" : nonPrefixValue;
                const newData = isPlainObject(data) ? data : data?.[index ?? 0];
                const matchData = isObject(newData?.[currentValue]) ? newData[currentValue] : newData;
                const dataMapping = [
                    {
                        ...mappingItem,
                        name: key,
                        value: isObjectFormat
                            ? nonPrefixValue.replace(currentValue, "$")
                            : isPlainObject(matchData)
                            ? mappingItem.value.replace(new RegExp("\\[(\\*|\\d+)\\](?=\\.)"), "")
                            : mappingItem.value
                    }
                ];
                const dataParsingResult = dataParsing(matchData, dataMapping);
                const matchValue = obj[matchKey];
                obj[matchKey] = matchValue ? merge(matchValue, dataParsingResult) : dataParsingResult;
            }
        } else {
            obj[key] = transformDataType(value, mappingItem.type);
        }

        if (isUndefined(index)) {
            result = obj;
        } else {
            result[index] = obj;
        }
        return result;
    };

    const parseArrayData = (result: any) => {
        const regExp = new RegExp("(?<=\\[)(\\*|\\d+)(?=])");
        const prefixSymbol = name.match(regExp)?.[0] || "";

        if (prefixSymbol === "*") {
            for (let index = 0, len = isArray(data) ? data.length : 1; index < len; index++) {
                result = parsePlainObjectData(result, index);
            }
        } else if (isNumber(+prefixSymbol)) {
            result = parsePlainObjectData(result, +prefixSymbol);
        }
        return result;
    };

    return isArray(result) ? parseArrayData(result) : parsePlainObjectData(result);
}
