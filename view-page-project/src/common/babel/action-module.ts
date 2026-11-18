import { transform } from "./transform";

export class ActionModule {
    public source: string = "";
    public compiled: string = "";
    public list: Array<{
        name: string;
        [key: string]: string;
    }> = [];

    public constructor(code?: string) {
        if (!code) return;
        this.source = code;
        this.compile();
    }

    public compile(code?: string) {
        if (code) {
            this.source = code;
        }
        this.compiled = (<any>window).compileJs(this.source);
        const exports = transform(this.compiled, this);
        this.list = Object.keys(exports).map(v => ({ name: v, value: v }));
    }
}
