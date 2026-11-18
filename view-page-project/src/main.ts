import Vue from "vue";
import "@/common/plugins/antd";
// import Antd from "ant-design-vue";
import "@/common/utils/vue-function";
import "@/assets/styles";
import VueViewer from "v-viewer";
import "viewerjs/dist/viewer.css";
import "@/common/utils/registerHooks";
import initSetting, { passwordlessLogin } from "@/common/utils/setting";
import Bus from "@/common/bus";
import Timer from "@/common/timer";
import moment from "moment";
import "moment/locale/zh-cn";
moment.localeData("zh-cn");
import { Credential } from "@/common/utils/credential";
import Screen from "@/assets/styles/screen";
import router from "./router";
import directives from "@/common/directive";
// import VueDragResize from "drag-resize-wk";
import VueLazyload from "vue-lazyload";
import Clipboard from "v-clipboard";
import * as echarts from "echarts";
import "echarts-gl";
import ECharts from "vue-echarts";
import VueAwesomeSwiper from "vue-awesome-swiper";
import { VueAxios } from "@/common/utils/axios";
import Popup from "@/components/popup";
import dayjs from "dayjs";
import zhcn from "dayjs/locale/zh-cn";
import EGovaMap from "egovamap";

dayjs.locale(zhcn);

import * as echartsWordcloud from "echarts-wordcloud";
import * as VuePropertyDecorator from "vue-property-decorator";
import * as LodashEs from "lodash-es";
import * as monsterFunction from "@/common/utils/function";
import monsterComponent from "@/common/mixins/component";

// 方便hook中使用
import $ from "jquery";
import { isFurl, isLocalStaticResourceUrl } from "@/common/utils/function";

// import DragResizeGroup from "drag-resize-group";
import DragResizeGroup from "@/components/drag-resize-group";
import { errorImage, emptyImage } from "@/common/utils/image";
import VueXss from "vue-xss";
import xssOpts from "./common/utils/xss-opts";
import * as JSEncrypt from "jsencrypt";
import VueApiPlugin from "@/common/utils/apiPlugins";
Vue.use(VueXss, xssOpts);
Vue.use(DragResizeGroup);
// Vue.use(Antd);

Vue.config.productionTip = false;
Vue.use(directives);
Vue.use(Bus);
Vue.use(Timer);
// Vue.use(dataV);
// Vue.use(VueDragResize);
Vue.component("g-ECharts", ECharts);
Vue.use(Popup, { containerId: "view" });
Vue.use(VueAxios);
Vue.use(Clipboard);
Vue.use(VueAwesomeSwiper);
Vue.use(VueViewer);
Vue.use(VueLazyload, {
    preLoad: 1.3,
    error: errorImage,
    loading: require("@/assets/images/loading.png"),
    attempt: 1,
    filter: {
        webp(listener: any, options: any) {
            if (!options.supportWebp) return;
            if (listener?.src === null || listener?.src === "") listener.src = emptyImage;
            if (
                listener?.src &&
                listener.src.indexOf("data:image") !== 0 &&
                !(isFurl(listener?.src) || listener.src.indexOf((<any>window).webSetting.serviceUrl) === 0 || listener.src.indexOf("static/") === 0 || listener.src.indexOf("./static/") === 0)
            ) {
                listener.src = (<any>window).webSetting?.serviceUrl + listener.src;
            }
        }
    }
});
Vue.use(VueApiPlugin);

if (!(<any>window).echarts) (<any>window).echarts = echarts;
if (!(<any>window).Vue) (<any>window).Vue = Vue;
if (!(<any>window).VuePropertyDecorator) (<any>window).VuePropertyDecorator = VuePropertyDecorator;
if (!(<any>window).echartsWordcloud) (<any>window).echartsWordcloud = echartsWordcloud;
if (!(<any>window).LodashEs) (<any>window).LodashEs = LodashEs;
if (!(<any>window).monsterFunction) (<any>window).monsterFunction = monsterFunction;
if (!(<any>window).monsterComponent) (<any>window).monsterComponent = monsterComponent;
if (!(<any>window).dayjs) (<any>window).dayjs = dayjs;
if (!(<any>window).moment) (<any>window).moment = moment;
if (!(<any>window).$) (<any>window).$ = $;
if (!(<any>window).EGovaMap) (<any>window).EGovaMap = EGovaMap;
if (!(<any>window)["JSEncrypt"]) (<any>window)["JSEncrypt"] = JSEncrypt;

initSetting().then(async () => {
    await passwordlessLogin();
    new Vue({
        router,
        mounted() {
            Vue.prototype.$screen = new Screen();
            (<any>window).jumpInner = (para: any) => {
                const project = this.$route.query.project;
                this.$router.push({ ...para, query: { ...para.query, ...(project ? { project } : {}) } });
            };
        },
        template: "<div id='app'><router-view /></div>"
    }).$mount("#app");
});
