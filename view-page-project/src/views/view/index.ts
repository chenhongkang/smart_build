import { Vue, Component } from "vue-property-decorator";
import { loadScript } from "@/common/utils/function";
import { loadPreviewCards } from "./package-card";
const WithRender = require("./index.html");
require("./index.scss");

@WithRender
@Component
export default class Preview extends Vue {
    cardList = [
        {
            name: "A2025117",
            style: {
                top: 0,
                left: 0
            }
        },
        {
            name: "PM202409140",
            style: {
                top: 500,
                left: 0
            }
        },
        {
            name: "PM202409142",
            style: {
                top: 0,
                left: 600
            }
        }
    ];
    loadedCards: any[] = [];
    private loadingScripts = new Map<string, Promise<any>>();

    async mounted() {
        this.loadedCards = await loadPreviewCards(this.cardList, process.env.BASE_URL || "/", {
            fetchStyle: async url => {
                const response = await fetch(url);
                if (!response.ok) throw new Error(`配置加载失败 (${response.status})：${url}`);
                return response.json();
            },
            loadScript: (url, code, version) => {
                if (!this.loadingScripts.has(url)) {
                    this.loadingScripts.set(url, loadScript({ para: { src: url, code, version } }));
                }
                return this.loadingScripts.get(url)!;
            },
            getExport: name => (window as any)[name],
            register: (name, component) => Vue.component(name, component)
        });
    }
}
