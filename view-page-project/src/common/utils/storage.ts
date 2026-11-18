const initExpires = 1000 * 60 * 60 * 24;
const localStorage: Storage = window.localStorage;

const Storage = {
    get(key: string) {
        try {
            let { expires, value } = JSON.parse(localStorage.getItem(this.getKey(key)) as string) || {};
            if (expires && Date.now() > Number(expires)) {
                this.remove(key);
                value = null;
                console.error(`该${key}的storage已经过期!`);
            }
            return value;
        } catch (error) {
            return error;
        }
    },
    set(key: string, value: string | object | any[] | number, opts?: { expires: number | "60s" }) {
        let expires: number = 0;
        if (opts?.expires) expires = Date.now() + (opts?.expires === "60s" ? 1000 * 60 : opts?.expires * initExpires); // 临时修改
        const data = { expires, value };
        localStorage.setItem(this.getKey(key), JSON.stringify(data));
    },
    remove(key: string) {
        localStorage.removeItem(this.getKey(key));
    },
    getKey(key: string): string {
        return encodeURIComponent(`${location.hostname}_wukong_${key}`);
    }
};

export default Storage;
