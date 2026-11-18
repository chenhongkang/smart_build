import { forIn, isEmpty } from "lodash-es";

const intervalTimers: any = {};
const outTimers: any = {};

const destroyTime = function(this: any) {
    Timer.clear(this);
    if (isEmpty(intervalTimers[this._uid])) delete intervalTimers[this._uid];
    if (isEmpty(outTimers[this._uid])) delete outTimers[this._uid];
};

const addDestroy = function(vm: { $options: any; _uid: any }, type: "out" | "interval") {
    const destroyed = vm.$options.destroyed;
    if (type === "out") {
        if (!outTimers[vm._uid]) outTimers[vm._uid] = {};
    } else if (type === "interval") {
        if (!intervalTimers[vm._uid]) intervalTimers[vm._uid] = {};
    }
    if (!destroyed.includes(destroyTime)) destroyed.push(destroyTime);
};

const Timer = {
    setInterval: (vm: { $options: any; _uid: any }, name: string, cb: Function, timeout: number) => {
        if (!vm || !name || !cb || !timeout) return;
        addDestroy(vm, "interval");
        if (intervalTimers[vm._uid]?.[name]) clearInterval(intervalTimers[vm._uid][name]);
        intervalTimers[vm._uid][name] = setInterval(cb, timeout);
    },
    clearInterval: (vm: { _uid: any }, name?: string) => {
        if (name) {
            if (intervalTimers[vm._uid]?.[name]) {
                clearInterval(intervalTimers[vm._uid][name]);
                delete intervalTimers[vm._uid][name];
                return;
            }
        }

        forIn(intervalTimers[vm._uid], (val, key) => {
            Timer.clearInterval(vm, key);
        });
    },
    setTimeout: (vm: { $options: any; _uid: any }, name: string, cb: Function, timeout: number) => {
        if (!vm || !name || !cb || !timeout) return;
        addDestroy(vm, "out");
        if (outTimers[vm._uid]?.[name]) clearTimeout(outTimers[vm._uid][name]);
        outTimers[vm._uid][name] = setTimeout(cb, timeout);
    },
    clearTimeout: (vm: { _uid: any }, name?: string) => {
        if (name) {
            if (outTimers[vm._uid]?.[name]) {
                clearTimeout(outTimers[vm._uid][name]);
                delete outTimers[vm._uid][name];
                return;
            }
        }

        forIn(outTimers[vm._uid], (val, key) => {
            Timer.clearTimeout(vm, key);
        });
    },
    clear: (vm: { _uid: any }) => {
        Timer.clearInterval(vm);
        Timer.clearTimeout(vm);
    }
};

export default Timer;
