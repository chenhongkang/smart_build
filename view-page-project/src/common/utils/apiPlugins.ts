// 按需导入你需要挂载的所有 API
import {
    defineComponent,
    ref,
    reactive,
    computed,
    watch,
    watchEffect,
    onMounted
    // 继续添加你需要的 API
} from "vue";

// 定义插件对象，标准 install 形式
const VueApiPlugin = {
    // install 方法：Vue 插件标准格式
    install(app: any) {
        // 把所有需要的 API 挂载到全局 Vue 实例上
        const globalApis = {
            defineComponent,
            ref,
            reactive,
            computed,
            watch,
            watchEffect,
            onMounted
        };

        // 批量挂载（兼容 Vue 2/3 全局挂载方式）
        Object.keys(globalApis).forEach(key => {
            // 同时挂载到 Vue 构造函数（兼容老写法）
            (app as any)[key] = globalApis[key as keyof typeof globalApis];
        });
    }
};

export default VueApiPlugin;
