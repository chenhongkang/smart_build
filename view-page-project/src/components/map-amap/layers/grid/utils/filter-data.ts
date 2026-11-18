type Truth = boolean | null;
type Predicate = (row: any) => Truth;
type Value = (row: any) => any;
interface Token {
    kind: string;
    text: string;
}

const own = (object: any, key: string) => object != null && Object.prototype.hasOwnProperty.call(object, key);
const blocked = new Set(["__proto__", "prototype", "constructor"]);

function fieldValue(row: any, path: string[]) {
    if (path.some(key => blocked.has(key))) throw new Error("不支持的过滤字段");
    const read = (object: any) => path.reduce((value, key) => (own(value, key) ? value[key] : undefined), object);
    if (path[0] === "properties") return read(row);
    const properties = read(own(row, "properties") ? row.properties : undefined);
    return properties !== undefined ? properties : read(row);
}

function equal(a: any, b: any): Truth {
    if (a == null || b == null) return null;
    if (!["string", "number", "boolean"].includes(typeof a) || !["string", "number", "boolean"].includes(typeof b)) return false;
    return String(a) === String(b);
}

/** SQL条件子集，只解析数据表达式，不执行脚本或访问原型链。 */
export function compileFilter(expression: string): (row: any) => boolean {
    if (typeof expression !== "string" || expression.length > 8192) throw new Error("过滤条件类型或长度无效");
    if (!expression.trim()) return () => true;
    const tokens: Token[] = [];
    const pattern = /\s+|'(?:[^']|'')*'|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|>=|<=|<>|!=|[=><(),.+-]/uy;
    let position = 0;
    while (position < expression.length) {
        pattern.lastIndex = position;
        const match = pattern.exec(expression);
        if (!match) throw new Error(`过滤条件在位置${position + 1}含不支持的语法`);
        position = pattern.lastIndex;
        const text = match[0];
        if (/^\s/.test(text)) continue;
        const kind = text[0] === "'" ? "string" : /^\d|^\.\d/.test(text) ? "number" : /^[\p{L}_]/u.test(text) ? "word" : "symbol";
        tokens.push({ kind, text });
        if (tokens.length > 512) throw new Error("过滤条件过于复杂");
    }
    let cursor = 0;
    let depth = 0;
    const take = (text: string) => {
        const token = tokens[cursor];
        if (token && token.kind !== "string" && token.text.toUpperCase() === text) {
            cursor++;
            return true;
        }
        return false;
    };
    const expect = (text: string) => {
        if (!take(text)) throw new Error(`过滤条件缺少${text}`);
    };
    const value = (): Value => {
        const token = tokens[cursor++];
        if (!token) throw new Error("过滤条件缺少字段或值");
        if (token.kind === "string") {
            const literal = token.text.slice(1, -1).replace(/''/g, "'");
            return () => literal;
        }
        if (token.kind === "number" || token.text === "-" || token.text === "+") {
            const numberToken = token.kind === "number" ? token : tokens[cursor++];
            if (numberToken?.kind !== "number") throw new Error("过滤条件数值无效");
            const literal = Number((token.text === "-" ? "-" : "") + numberToken.text);
            if (!Number.isFinite(literal)) throw new Error("过滤条件数值无效");
            return () => literal;
        }
        if (token.kind !== "word") throw new Error("过滤条件字段无效");
        const keyword = token.text.toUpperCase();
        if (["NULL", "TRUE", "FALSE"].includes(keyword)) return () => (keyword === "NULL" ? null : keyword === "TRUE");
        if (["AND", "OR", "NOT", "IN", "IS", "LIKE", "SELECT"].includes(keyword)) throw new Error("不支持的过滤语法");
        const path = [token.text];
        while (take(".")) {
            const part = tokens[cursor++];
            if (part?.kind !== "word") throw new Error("过滤条件字段路径无效");
            path.push(part.text);
        }
        if (path.some(key => blocked.has(key))) throw new Error("不支持的过滤字段");
        return row => fieldValue(row, path);
    };
    const comparison = (): Predicate => {
        if (take("(")) {
            if (++depth > 32) throw new Error("过滤条件嵌套过深");
            const predicate = or();
            expect(")");
            depth--;
            return predicate;
        }
        const left = value();
        if (take("IS")) {
            const not = take("NOT");
            expect("NULL");
            return row => (left(row) == null) !== not;
        }
        const not = take("NOT");
        if (take("IN")) {
            expect("(");
            const values = [value()];
            while (take(",")) values.push(value());
            expect(")");
            return row => {
                const actual = left(row);
                let unknown = actual == null;
                for (const item of values) {
                    const result = equal(actual, item(row));
                    if (result === true) return !not;
                    if (result === null) unknown = true;
                }
                return unknown ? null : not;
            };
        }
        if (not) throw new Error("NOT仅支持NOT IN");
        const operator = tokens[cursor++]?.text;
        if (!["=", "!=", "<>", ">", ">=", "<", "<="].includes(operator)) throw new Error("不支持的过滤操作符");
        const right = value();
        return row => {
            const a = left(row),
                b = right(row);
            if (a == null || b == null) return null;
            if (operator === "=") return equal(a, b);
            if (operator === "!=" || operator === "<>") return !equal(a, b);
            if (!["string", "number"].includes(typeof a) || !["string", "number"].includes(typeof b)) return false;
            const numeric = typeof a === "number" || typeof b === "number";
            const x = numeric ? Number(a) : a,
                y = numeric ? Number(b) : b;
            if (numeric && (!Number.isFinite(x) || !Number.isFinite(y))) return false;
            if (operator === ">") return x > y;
            if (operator === ">=") return x >= y;
            if (operator === "<") return x < y;
            return x <= y;
        };
    };
    const and = (): Predicate => {
        let left = comparison();
        while (take("AND")) {
            const a = left,
                b = comparison();
            left = row => {
                const x = a(row),
                    y = b(row);
                return x === false || y === false ? false : x === null || y === null ? null : true;
            };
        }
        return left;
    };
    const or = (): Predicate => {
        let left = and();
        while (take("OR")) {
            const a = left,
                b = and();
            left = row => {
                const x = a(row),
                    y = b(row);
                return x === true || y === true ? true : x === null || y === null ? null : false;
            };
        }
        return left;
    };
    const predicate = or();
    if (cursor !== tokens.length) throw new Error("过滤条件含不支持的尾部语法");
    return row => predicate(row) === true;
}

export function filterPolygonData(data: any, expression: string | null | undefined) {
    const matches = compileFilter(expression == null ? "" : expression);
    if (Array.isArray(data)) return data.filter(matches);
    if (Array.isArray(data?.features)) return { ...data, features: data.features.filter(matches) };
    return [];
}
