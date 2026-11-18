import { Credential } from "@/common/utils/credential";

export function registerClientMonitor() {
    // 全局注册配置
    const collector = (window as any).webSetting.SKY_WALKING_CONFIG_COLLECTOR;
    if (collector) {
        import("skywalking-client-js").then((ClientMonitor: any) => {
            const traceTimeInterval = (window as any).webSetting.SKY_WALKING_CONFIG_TRACE_INTERVAL || 60000;
            if (!collector) return;
            if (ClientMonitor?.register) {
                ClientMonitor.register({
                    collector,
                    service: "wukong",
                    serviceVersion: "1.0.0",
                    pagePath: location.href,

                    // 错误追踪
                    jsErrors: true,
                    apiErrors: true,
                    resourceErrors: true,
                    vue: true,

                    // 性能追踪
                    autoTracePerf: true,
                    useFmp: true,
                    enableSPA: false,

                    // 网络追踪
                    traceSDKInternal: true,
                    detailMode: true,
                    noTraceOrigins: [],
                    traceTimeInterval
                });
            }

            // 自定义 tag
            const userInfo = Credential.user;
            if (userInfo && ClientMonitor?.setCustomTags) {
                ClientMonitor.setCustomTags([
                    { key: "filter-user-name", value: userInfo.name },
                    { key: "filter-user-phone", value: userInfo.phone }
                ]);
            }
        });
    }
}
