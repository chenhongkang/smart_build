import { mergeOptions, parseParameters } from "./options";
export interface ExtensionValue {
    enabled: boolean;
    parameters: any;
}
export class ExtensionDraft {
    text: string;
    enabled: boolean;
    error = "";
    busy = false;
    saved: ExtensionValue;
    private serial: Promise<any> = Promise.resolve();
    private revision = 0;
    private disposed = false;
    constructor(initial: ExtensionValue, private validate: (value: ExtensionValue) => Promise<any>, private persist: (value: ExtensionValue) => Promise<any>, private persisted = true) {
        this.saved = mergeOptions({}, initial);
        this.enabled = initial.enabled;
        this.text = JSON.stringify(initial.parameters, null, 4);
    }
    save(text: string, enabled = this.enabled, closing = false): Promise<boolean> {
        this.text = text;
        this.enabled = enabled;
        const revision = ++this.revision;
        this.busy = true;
        const run = async () => {
            if (this.disposed || revision !== this.revision) return false;
            try {
                let parameters;
                try {
                    parameters = parseParameters(text);
                } catch (error) {
                    if (!closing) throw error;
                    parameters = this.saved.parameters;
                }
                const next = { enabled, parameters };
                if (!this.persisted || JSON.stringify(next) !== JSON.stringify(this.saved)) {
                    if (enabled) await this.validate(next);
                    if (this.disposed || revision !== this.revision) return false;
                    await this.persist(next);
                    this.saved = mergeOptions({}, next);
                    this.persisted = true;
                }
                if (revision === this.revision) {
                    this.enabled = next.enabled;
                    try {
                        parseParameters(this.text);
                        this.error = "";
                    } catch (error) {
                        this.error = (error as Error).message;
                    }
                }
                return true;
            } catch (error) {
                if (!this.disposed && revision === this.revision) {
                    this.error = (error as Error).message || "参数保存失败";
                    this.enabled = this.saved.enabled;
                }
                return false;
            } finally {
                if (revision === this.revision) this.busy = false;
            }
        };
        const result = this.serial.then(run);
        this.serial = result.catch(() => undefined);
        return result;
    }
    dispose() {
        this.disposed = true;
        this.revision++;
    }
}
