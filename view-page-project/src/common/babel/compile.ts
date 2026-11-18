import * as JSDC from "jsdc";

export function compileJs(code: string) {
    return JSDC.parse(code);
}
