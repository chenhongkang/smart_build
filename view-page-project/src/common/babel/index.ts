import { compileJs } from "./compile";

if (!(<any>window)?.compileJs) {
    (<any>window).compileJs = compileJs;
}
