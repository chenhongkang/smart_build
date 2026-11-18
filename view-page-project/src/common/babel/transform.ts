export function transform(compiled: string, vm: any) {
    const code = `
        (function anonymous($scope
            ) {
             return (function(){return (function (exports, module) { ${compiled}  })}).call($scope) //# sourceURL=pageCode.js
        })
        `;
    const exports: any = {};
    window.eval(code)(vm)(exports, []);
    return exports;
}
