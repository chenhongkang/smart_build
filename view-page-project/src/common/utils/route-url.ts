function getCurrentRouterMode() {
    return process.env.VUE_APP_ROUTER_MODE === "history" ? "history" : "hash";
}

function normalizeQuery(query?: Record<string, any>) {
    const params = new URLSearchParams();
    Object.keys(query || {}).forEach(key => {
        const value = query?.[key];
        if (value === undefined || value === null || value === "") return;
        params.set(key, String(value));
    });
    const queryString = params.toString();
    return queryString ? `?${queryString}` : "";
}

export function getRouteUrl(routePath: string, query?: Record<string, any>) {
    const normalizedPath = routePath.startsWith("/") ? routePath : `/${routePath}`;
    const queryString = normalizeQuery(query);
    if (getCurrentRouterMode() === "history") {
        const base = (process.env.BASE_URL || "/").replace(/\/$/, "");
        return `${base}${normalizedPath}${queryString}` || "/";
    }
    const base = location.pathname;
    return `${base}#${normalizedPath}${queryString}`;
}

export function getRouteLocation(routePath: string, query?: Record<string, any>) {
    return window.location.origin + getRouteUrl(routePath, query);
}

export function openRoute(routePath: string, query?: Record<string, any>, target = "_blank") {
    window.open(getRouteUrl(routePath, query), target);
}
