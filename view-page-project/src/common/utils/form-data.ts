const isUndefined = (value: undefined) => value === undefined;

const isNull = (value: null) => value === null;

const isBoolean = (value: any) => typeof value === "boolean";

const isObject = (value: any) => value === Object(value);

const isArray = (value: any) => Array.isArray(value);

const isDate = (value: any) => value instanceof Date;

const isBlob = (value: { size: any; type: any; slice: any }) => value && typeof value.size === "number" && typeof value.type === "string" && typeof value.slice === "function";

const isFile = (value: any) => isBlob(value) && typeof value.name === "string" && (typeof value.lastModifiedDate === "object" || typeof value.lastModified === "number");

const dealOnlyObj = (
    obj: { [x: string]: any },
    pre: string | undefined,
    cfg: { indices?: any; nullsAsUndefineds?: any; booleansAsIntegers?: any; allowEmptyArrays?: any } | undefined,
    fd: FormData | undefined
) => {
    Object.keys(obj).forEach(prop => {
        const value = obj[prop];

        if (isArray(value)) {
            while (prop.length > 2 && prop.lastIndexOf("[]") === prop.length - 2) {
                prop = prop.substring(0, prop.length - 2);
            }
        }

        const key = pre ? pre + "[" + prop + "]" : prop;

        Serialize(value, cfg, fd, key);
    });
};

const dealArray = (obj: any[], pre: string, cfg: { indices?: any; nullsAsUndefineds?: any; booleansAsIntegers?: any; allowEmptyArrays?: any }, fd: FormData) => {
    if (obj.length) {
        obj.forEach((value: any, index: any) => {
            const key = pre + "[" + (cfg?.indices ? index : "") + "]";

            Serialize(value, cfg, fd, key);
        });
    } else if (cfg.allowEmptyArrays) {
        fd.append(pre + "[]", "");
    }
};

const dealBool = (obj: any, pre: string, cfg: any, fd: FormData) => {
    if (cfg.booleansAsIntegers) {
        fd.append(pre, obj ? "1" : "0");
    } else {
        fd.append(pre, obj);
    }
};

const dealNull = (pre: string, cfg: any, fd: FormData) => {
    if (!cfg.nullsAsUndefineds) {
        fd.append(pre, "");
    }
};

const Serialize = (obj: any, cfg?: { indices?: any; nullsAsUndefineds?: any; booleansAsIntegers?: any; allowEmptyArrays?: any }, fd?: FormData, pre = "") => {
    cfg = cfg || {};

    cfg.indices = isUndefined(cfg.indices) ? false : cfg.indices;

    cfg.nullsAsUndefineds = isUndefined(cfg.nullsAsUndefineds) ? false : cfg.nullsAsUndefineds;

    cfg.booleansAsIntegers = isUndefined(cfg.booleansAsIntegers) ? false : cfg.booleansAsIntegers;

    cfg.allowEmptyArrays = isUndefined(cfg.allowEmptyArrays) ? false : cfg.allowEmptyArrays;

    fd = fd || new FormData();

    if (isUndefined(obj)) {
        return fd;
    } else if (isNull(obj)) {
        dealNull(pre, cfg, fd);
    } else if (isBoolean(obj)) {
        dealBool(obj, pre, cfg, fd);
    } else if (isArray(obj)) {
        dealArray(obj, pre, cfg, fd);
    } else if (isDate(obj)) {
        fd.append(pre, obj.toISOString());
    } else if (isObject(obj) && !isFile(obj) && !isBlob(obj)) {
        dealOnlyObj(obj, pre, cfg, fd);
    } else {
        fd.append(pre, obj);
    }

    return fd;
};

export default Serialize;
