import { compileOptions } from "./options";
const registries = new WeakMap<object, Map<string, EngineExtensionRuntime>>();
export class EngineExtensionRuntime {
    handle: any = null;
    name = "";
    preview: any = null;
    base: any = null;
    private key = "";
    private queue: Promise<any> = Promise.resolve();
    private epoch = 0;
    private disposed = false;
    private visible = true;
    constructor(public map: any, public sceneID: string, public defaultName: string) {}
    private registry() {
        if (!registries.has(this.map)) registries.set(this.map, new Map());
        return registries.get(this.map)!;
    }
    async validate(base: any, extension: any) {
        const options = compileOptions(base, extension, this.defaultName, this.sceneID);
        const key = JSON.stringify([this.sceneID, options.layerName]);
        const owner = this.registry().get(key);
        if (owner && owner !== this) throw new Error("图层名称已被占用：" + options.layerName);
        const existing = await this.map.getLayer(options.layerName, this.sceneID);
        if (existing && existing !== this.handle) throw new Error("场景中已存在同名图层：" + options.layerName);
        return options;
    }
    create(method: string, base: any, extension: any, beforeRelease?: () => void): Promise<any> {
        const epoch = this.epoch;
        const job = async () => {
            if (this.disposed || epoch !== this.epoch) throw new Error("图层操作已取消");
            if (typeof this.map[method] !== "function") throw new Error("引擎不支持当前图层接口：" + method);
            const options = await this.validate(base, extension);
            const key = JSON.stringify([this.sceneID, options.layerName]);
            const owner = this.registry().get(key);
            if (owner && owner !== this) throw new Error("图层名称正在创建：" + options.layerName);
            this.registry().set(key, this);
            try {
                beforeRelease?.();
                await this.releaseHandle(key);
                if (this.disposed || epoch !== this.epoch) throw new Error("图层操作已取消");
                const handle = await this.map[method](options);
                if (!handle || typeof handle.destroy !== "function" || (await this.map.getLayer(options.layerName, this.sceneID)) !== handle) throw new Error("引擎未返回已登记的有效图层");
                if (this.disposed || epoch !== this.epoch) {
                    await handle.destroy();
                    throw new Error("图层操作已取消");
                }
                this.handle = handle;
                this.key = key;
                this.name = options.layerName;
                if (!this.visible && typeof handle.hide === "function") await handle.hide();
                this.base = base;
                this.preview = options;
                const destroy = handle.destroy.bind(handle);
                let pending: Promise<any> | null = null;
                handle.destroy = () => {
                    if (!pending)
                        pending = Promise.resolve()
                            .then(destroy)
                            .then(() => {
                                if (this.handle === handle) {
                                    this.handle = null;
                                    if (this.registry().get(key) === this) this.registry().delete(key);
                                }
                            });
                    return pending;
                };
                return handle;
            } catch (error) {
                if (this.registry().get(key) === this && this.key !== key) this.registry().delete(key);
                if (!this.handle && this.registry().get(key) === this) this.registry().delete(key);
                throw error;
            }
        };
        const result = this.queue.then(job);
        this.queue = result.catch(() => undefined);
        return result;
    }
    private async releaseHandle(reserved = "") {
        const old = this.handle;
        const oldKey = this.key;
        if (old) await old.destroy();
        if (oldKey && oldKey !== reserved && this.registry().get(oldKey) === this) this.registry().delete(oldKey);
        if (reserved) this.registry().set(reserved, this);
        this.handle = null;
        this.key = reserved;
    }
    invalidate() {
        this.epoch++;
    }
    setVisible(visible: boolean): Promise<any> {
        this.visible = visible;
        const update = this.queue.then(() => {
            const method = this.visible ? "show" : "hide";
            return this.handle?.[method]?.();
        });
        this.queue = update.catch(() => undefined);
        return update;
    }
    destroy(dispose = false): Promise<any> {
        this.epoch++;
        this.disposed = this.disposed || dispose;
        const result = this.queue.then(() => this.releaseHandle());
        this.queue = result.catch(() => undefined);
        return result;
    }
}
