export async function executeCustomAction(that: any, sourceCode: any, defaultParams: any) {
    if (typeof sourceCode === "string" && sourceCode.indexOf("async") !== -1) {
        console.warn("请基于ES5修改脚本！");
    }
    const handler = new Function(`return ${sourceCode}`)().bind(that);
    return await handler(defaultParams);
}
