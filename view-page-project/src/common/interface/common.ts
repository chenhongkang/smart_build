type RouteName = "project" | "screen" | "model" | "themes" | "template-manage" | "template-detail" | "projectModel" | "collaboration-projects";
type PathName = "/create-project/page" | "/create-project/theme";
export interface RouteStackParams {
    name?: RouteName;
    path?: PathName; // 返回到重定向页面使用path
    params?: {
        paramsInfo?: any;
        queryInfo?: any; // 存放路由中的query信息
        menuInfo?: any; // 模板管理菜单信息
        templateInfo?: any; // 模板管理模板信息
    };
}
export interface RouteStack {
    [key: string]: RouteStackParams[];
}
