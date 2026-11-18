export function getConfigs(config: any) {
    const values: any = {};
    for (const group of config?.configuration || []) {
        values[group.name] = Array.isArray(group.value) ? group.value.reduce((result: any, field: any) => ({ ...result, [field.name]: field.value }), {}) : group.value;
    }
    return { layer: values.layer || {}, api: typeof values.engine?.api === "string" ? values.engine.api.trim() : "", parameters: values.engine?.parameters ?? {} };
}
