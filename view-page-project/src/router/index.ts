import Vue from "vue";
import { Credential } from "@/common/utils/credential";
import VueRouter, { RouteConfig, RawLocation } from "vue-router";

const originalPush = VueRouter.prototype.push;
VueRouter.prototype.push = function push(location: any) {
    return (originalPush.call(this, location) as any).catch((err: any) => err);
};

Vue.use(VueRouter);

const routes: Array<RouteConfig> = [
    {
        path: "/",
        redirect: "/view"
    },
    {
        name: "view",
        path: "/view",
        meta: {
            title: "预览"
        },
        component: () => import("@/views/view")
    },
    {
        name: "map",
        path: "/map",
        meta: { title: "玄奘底图预览" },
        component: () => import("@/views/MapPreview.vue")
    },
    {
        name: "dashboard",
        path: "/dashboard",
        meta: {
            title: "天河环卫运行大屏"
        },
        component: () => import("@/views/dashboard")
    },
    {
        name: "probe",
        path: "/probe",
        meta: {
            title: "组件实渲染候选"
        },
        component: () => import("@/views/probe")
    },
    {
        name: "login",
        path: "/login",
        meta: {
            title: "登录 - 悟空"
        },
        component: () => import("@/views/login2")
    }
];

function createRouter() {
    return new VueRouter({
        mode: "history",
        base: process.env.BASE_URL,
        routes
    });
}

const router = createRouter();

export function registerLoginPermissionRoutes() {
    // 基座登录后重建自身路由，保持预览入口及账号切换后的路由隔离。
    (router as any).matcher = (createRouter() as any).matcher;
}

export function resolveLoginTarget(target: any): RawLocation {
    if (!target || (target.name !== "view" && target.path !== "/view") || (target.path && target.path !== "/view") || (target.name && target.name !== "view")) return { name: "view" };
    return { name: "view", query: target.query && typeof target.query === "object" && !Array.isArray(target.query) ? target.query : {} };
}

router.beforeEach((to, from, next) => {
    if (to.name === "view" && !Credential.token) {
        const target = { path: "/view", query: to.query };
        next({ name: "login", query: { redirectUrl: encodeURIComponent(JSON.stringify(target)) } });
        return;
    }
    if (to.name === "login" && Credential.token) {
        let target;
        try {
            target = JSON.parse(decodeURIComponent(String(to.query.redirectUrl || "")));
        } catch (error) {
            target = null;
        }
        next(resolveLoginTarget(target));
        return;
    }
    next();
});

router.onReady(
    async () => {
        if (Credential.token) {
            if ((window as any)?.webSetting.renewToken) {
                await Credential.renewToken();
            }
        }
        if (Credential.token) await Credential.getComposite();
    },
    () => router.push({ name: "login" })
);

export default router;
