import { Vue, Component } from "vue-property-decorator";
import { loadPreviewCards } from "../view/package-card";

const WithRender = require("./index.html");
require("./index.scss");

const publicPath = process.env.BASE_URL || "/";
const loadingComponents = new Map<string, Promise<any>>();

async function fetchJson(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`加载失败 (${response.status})：${url}`);
    return response.json();
}

function loadPackageScript(url: string) {
    return new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = url;
        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error(`组件脚本加载失败：${url}`));
        };
        document.head.appendChild(script);
    });
}

function frameOf(width: number, height: number, boxW: number, boxH: number) {
    const scale = Math.min(1, boxW / width, boxH / height);
    return { width, height, scale, displayWidth: width * scale, displayHeight: height * scale };
}

@WithRender
@Component
export default class ProbeGallery extends Vue {
    cards: any[] = [];
    error = "";
    cols = 3;
    boxW = 464;
    boxH = 160;

    async mounted() {
        const query = new URLSearchParams(window.location.search);
        const names = (query.get("pkgs") || "").split(",").map(name => name.trim()).filter(Boolean);
        this.cols = Number(query.get("cols")) || 3;
        this.boxW = Number(query.get("w")) || 464;
        this.boxH = Number(query.get("h")) || 160;
        let overrideData: any = null;
        const encoded = query.get("d");
        if (encoded) {
            try {
                overrideData = JSON.parse(decodeURIComponent(escape(window.atob(encoded))));
            } catch (error) {
                this.error = "自定义数据解析失败：" + (error instanceof Error ? error.message : String(error));
                return;
            }
        }
        if (!names.length) {
            this.error = "缺少 pkgs 参数";
            return;
        }
        try {
            const loaded = await loadPreviewCards(
                names.map(name => ({ name, style: {} })),
                publicPath,
                {
                    fetchStyle: fetchJson,
                    fetchData: fetchJson,
                    loadScript: loadPackageScript,
                    getExport: name => (window as any)[name],
                    register: (name, component) => Vue.component(name, component)
                },
                loadingComponents
            );
            this.cards = loaded.map(card => {
                if (!("config" in card)) return card;
                const moduleConfig: any = (card as any).moduleConfig || {};
                const width = Number(moduleConfig?.style?.width) || Number(card.config.base.width) || this.boxW;
                const height = Number(moduleConfig?.style?.height) || Number(card.config.base.height) || this.boxH;
                const data = overrideData
                    ? { type: "StaticData", cardData: Array.isArray(overrideData) ? overrideData : overrideData.cardData }
                    : (card as any).data;
                return { ...card, data, frame: frameOf(width, height, this.boxW, this.boxH) };
            });
        } catch (error) {
            this.error = error instanceof Error ? error.message : String(error);
        }
    }
}
