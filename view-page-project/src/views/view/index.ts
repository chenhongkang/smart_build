import { Vue, Component } from "vue-property-decorator";
import { getGridLayout, getPackagePage, getPackageRoot, getPreviewFrame, loadPreviewCards } from "./package-card";

const WithRender = require("./index.html");
require("./index.scss");

const publicPath = process.env.BASE_URL || "/";
const loadingComponents = new Map<string, Promise<any>>();
type LoadedCard = Awaited<ReturnType<typeof loadPreviewCards>>[number];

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

@WithRender
@Component
export default class Preview extends Vue {
    packageNames: string[] = [];
    searchInput = "";
    keyword = "";
    loadedCards: LoadedCard[] = [];
    page = 1;
    gridWidth = 0;
    loading = true;
    error = "";
    private gridObserver: ResizeObserver | null = null;

    get pagination() {
        return getPackagePage(this.packageNames, this.page, this.keyword);
    }

    get layout() {
        return getGridLayout(this.gridWidth);
    }

    get previewCards() {
        return this.loadedCards.map(card => ({
            ...card,
            frame: "config" in card ? getPreviewFrame(card.moduleConfig, card.config, this.layout.width) : null
        }));
    }

    created() {
        this.getIcons();
    }

    async mounted() {
        const grid = this.$refs.grid as HTMLElement;
        this.gridWidth = grid.clientWidth;
        this.gridObserver = new ResizeObserver(([entry]) => {
            this.gridWidth = entry.contentRect.width;
        });
        this.gridObserver.observe(grid);
        try {
            const names = await fetchJson(`${getPackageRoot(publicPath)}manifest.json`);
            if (!Array.isArray(names) || names.some(name => typeof name !== "string")) {
                throw new Error("组件清单格式不正确");
            }
            this.packageNames = names;
            await this.loadPage(1);
        } catch (error) {
            this.error = error instanceof Error ? error.message : String(error);
        } finally {
            this.loading = false;
        }
    }

    beforeDestroy() {
        this.gridObserver?.disconnect();
    }

    async changePage(page: number) {
        if (this.loading || page === this.page) return;
        this.$el.scrollIntoView({ block: "start" });
        await this.loadPage(page);
    }

    async searchTemplates() {
        const keyword = this.searchInput.trim();
        if (this.loading || this.error || keyword === this.keyword) return;
        this.keyword = keyword;
        await this.loadPage(1);
    }

    async clearSearch() {
        if (this.loading) return;
        this.searchInput = "";
        await this.searchTemplates();
    }

    private async loadPage(requestedPage: number) {
        const { names, page } = getPackagePage(this.packageNames, requestedPage, this.keyword);
        this.page = page;
        this.loading = true;
        this.loadedCards = [];
        try {
            this.loadedCards = await loadPreviewCards(names.map(name => ({ name, style: {} })), publicPath, {
                fetchStyle: fetchJson,
                fetchData: fetchJson,
                loadScript: loadPackageScript,
                getExport: name => (window as any)[name],
                register: (name, component) => Vue.component(name, component)
            }, loadingComponents);
        } finally {
            this.loading = false;
        }
    }

    iconsData: any = {};
    async getIcons() {
        let baseIcon: any = await this.service.get("/files/iconfont/base/iconfont.json?t" + new Date().getTime());
        let seniorIcon: any = await this.service.get("/files/iconfont/senior/iconfont.json?t" + new Date().getTime());
        if (!baseIcon || !seniorIcon) return;
        this.iconsData = { [baseIcon.font_family]: baseIcon.glyphs, [seniorIcon.font_family]: seniorIcon.glyphs };
    }
}
