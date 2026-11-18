import { Vue, Component, Watch, Prop } from "vue-property-decorator";
import {
    baseFileUrl,
    getDataKey,
    getFunction,
    getInteractionCurItem,
    getInteractionIds,
    getPageConfigs,
    getPath,
    getScreen,
    isMapCode,
    isReadyState,
    loadScript,
    deleteTestRunConfig
} from "@/common/utils/function";
import { cloneDeep, filter, forEach, isEmpty, isEqual, uniq } from "lodash-es";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class ContentView extends Vue {
    @Prop() pageId!: string;
    @Prop() popupId!: string;
    @Prop() para!: any;
    @Prop() isShowPopup!: boolean;
    pageInfo: any = {};
    pageInfoCache: any = {};
    size = { width: 0, height: 0 };
    style: any = {};
    interactions = [];
    disabledCards: string[] = [];

    get needUpdate() {
        return (data: any) => (isEmpty(data) ? true : this.isChange);
    }

    get interactionIds() {
        return getInteractionIds(this.interactions, this.disabledCards);
    }

    get pageCardsUse() {
        const orderData = this.getOrderDesc(this.pageInfo?.pageCards);
        return deleteTestRunConfig(this.$route.path, orderData);
    }

    getOrderDesc(list: Array<any>) {
        let curList = cloneDeep(list || []);
        curList.sort((p, n) => {
            const prev = this.interactionIds?.indexOf(p.id);
            const next = this.interactionIds?.indexOf(n.id);
            return prev - next;
        });
        if (localStorage.isTest) console.log(curList.map(it => ({ [it.id]: `${it.level}-${it.name}` })));
        return curList;
    }

    get packagesPath() {
        return (item: any) => `${baseFileUrl}${item.base.packageUrl}/`;
    }

    showView(item: any, moduleConfig?: any) {
        let { x, y, width, height } = getScreen(item, moduleConfig);
        if (x + width < 0 || y + height < 0 || x > this.size?.width || y > this.size?.height) return false;
        return true;
    }

    async dealVueComp(item: any) {
        try {
            await loadScript({ para: { src: getPath(item), ...item.base } });
            let comp = (<any>window)[this.getCode(item, true)] || (<any>window)[item.base.code];
            if (!comp) return;
            if (comp.default) comp = comp.default;
            Vue.component(this.getCode(item), comp);
            item.moduleConfig = comp.getConfigs(item.style);
            item.moduleData = comp.staticData?.data;
        } catch (error) {
            //
        }
    }

    async loadComp(list: Array<any>) {
        if (isEqual(this.pageInfo?.pageCards, list)) return;
        let returnList = [];
        for (const item of list) {
            if (item?.base && item.base?.code && item.base?.packageUrl && this.showView(item) && !isMapCode(item)) {
                await this.dealVueComp(item);
                returnList.push(item);
            } else {
                this.disabledCards.push(item.id);
            }
        }
        return returnList;
    }

    async getPage() {
        let res: any = await this.service.get(`/unity/page/detail/${this.pageId}?preview=true`);
        this.ishaving = false;
        this.isChange = true;
        if (!res || res.hasError || !res.result) {
            console.error(res.message);
            this.pageInfo = {};
            return;
        }
        let { width, height, style } = getPageConfigs(res.result?.style);
        if (!width || !height) {
            const styleInfo = getPageConfigs(res.result?.style, res.result);
            width = styleInfo?.width;
            height = styleInfo?.height;
            style = styleInfo?.style;
        }
        this.size = { width, height };
        this.style = style;
        if (res.result?.pageCards) res.result.pageCards = await this.loadComp(res.result?.pageCards);
        setTimeout(() => this.dealHook(this.hook?.afterScript), 0);
        this.dealFirstInteraction(res.result);
    }

    async getInteractions() {
        let res: any = await this.service.post("/unity/interaction/chain", { pageId: this.pageId, enabled: true });
        if (!res || !res.hasError) {
            if (!localStorage.isNoInteraction) this.interactions = res.result;
        }
    }

    getDealInteraction(list: Array<any>, item: any) {
        let value = getInteractionCurItem(item);
        if (value) list = list.concat([value]);
        return list;
    }

    getInteraction(curItem: any) {
        let on: any[] = [];
        let value: any[] = [];
        if (isEmpty(curItem)) return { on, emit: { value } };
        let id = curItem.id;
        forEach(this.interactions, (item: any) => {
            if (!this.disabledCards.includes(item.upstream) && !this.disabledCards.includes(item.downstream)) {
                if (item.downstream === id) on = this.getDealInteraction(on, item);
                if (item.upstream === id) value = this.getDealInteraction(value, item);
            }
        });
        let onInteractionSize = filter(on, itCur => itCur?.pageId === this.pageId && itCur?.upstreamType === "CARD" && itCur?.downstreamType === "CARD")?.length || 0;
        return { on, emit: { value, onInteractionSize } };
    }

    get dataKey() {
        return getDataKey();
    }

    dealItemInteraction(item: any) {
        let interaction = this.getInteraction(item);
        item.wukong_on_interaction = interaction.on;
        item.wukong_emit_interaction = interaction.emit;
        if (item.data?.type) item.data.type = (<any>this.dataKey)[item.data.type];
    }

    async dealFirstInteraction(pageInfo: any) {
        forEach(pageInfo?.pageCards, (item: any) => {
            this.dealItemInteraction(item);
        });

        this.pageInfo = pageInfo;
    }

    async dealHook(hookFun: string) {
        if (!hookFun || typeof hookFun !== "string") return;
        try {
            await getFunction(hookFun)(this);
        } catch (error) {
            console.error(error);
        }
    }

    hook: any = {};

    async getHook(pageId: string) {
        let res: any = await this.service.get(`/unity/page-hook/pageId/${pageId}?preview=true`);
        if (res && !res.hasError) this.hook = res.result;
    }

    ishaving = false;

    async updateInfo() {
        if (this.ishaving) return;
        this.ishaving = true;
        await this.getHook(this.pageId);
        await this.dealHook(this.hook?.preScript);
        await this.getInteractions();
        this.getPage();
    }

    loadData(nv: any) {
        if (nv) {
            this.updateInfo();
        } else {
            this.hook = {};
            this.pageInfo = {};
        }
    }

    @Watch("isShowPopup")
    async onHide(nv: boolean) {
        this.loadData(nv);
    }

    @Watch("pageId", { immediate: true })
    async onPage(nv: string) {
        this.loadData(nv);
    }

    isChange = true;

    @Watch("para", { deep: true })
    async onPara(nv: any) {
        if (nv) {
            this.isChange = false;
            this.updateInfo();
        }
    }

    getReadyState(curComp: any) {
        return isReadyState(curComp, this);
    }

    get dataType() {
        if (this.pageInfo?.previewMode === "STATIC") return getDataKey().STATICDATA;
        return "";
    }
}
