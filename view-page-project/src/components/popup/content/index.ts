import { Vue, Component, Watch, Prop } from "vue-property-decorator";
import { filterTree, loopItem } from "javascriptx";
import { reduceConfig } from "@/common/utils/function";
import {
    baseFileUrl,
    getDataKey,
    getInteractionCurItem,
    getInteractionIds,
    getPageConfigs,
    getPath,
    getPx,
    getScreen,
    isMapCode,
    isReadyState,
    loadScript,
    deleteTestRunConfig,
    dealHook
} from "@/common/utils/function";
import AiContainer from "@/components/ai-container";
import { getConfigToItem } from "@/common/utils/function-inside";
import { cloneDeep, filter, forEach, isEmpty, isEqual } from "lodash-es";
import "./index.scss";

const WithRender = require("./index.html");
type AnimateState = "in" | "out" | "idle";
const componentOpts = {
    // template: WithRender
    components: {
        AiContainer
    }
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
    interactions: any[] = [];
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
            item.customModuleName = getConfigToItem(item.style?.configuration);
            item.moduleData = comp.staticData?.data;
        } catch (error) {
            //
        }
    }

    getModuleStyle(item: any) {
        const { x, y, width, height } = item;
        let style = { left: getPx(x), top: getPx(y), width: getPx(width), height: getPx(height) };
        if (!width && !height) {
            style = { ...style, ...(isMapCode(item) ? this.getCmp(item) : item?.moduleConfig)?.style };
        }
        return style;
    }

    async registerComp(list: Array<any>) {
        for (const item of list) {
            if (item.beGroup && item.children?.length) {
                await this.registerComp(item.children);
            } else {
                if (!isMapCode(item) && item.base?.packageUrl) {
                    await this.dealVueComp(item);
                }
            }
        }
    }

    async registerCompNew(list: Array<any>, options: any = { compQueue: [], maxNum: 6, num: 0 }, parentResolve?: (value: unknown) => void) {
        return new Promise(resolve => {
            const loadNextComp = () => {
                options.num--;
                if (!options.num && !options.compQueue.length) {
                    (parentResolve || resolve)(list);
                } else if (options.compQueue.length) {
                    options.num++;
                    this.dealVueComp(options.compQueue.shift())
                        .then(loadNextComp)
                        .catch(loadNextComp);
                }
            };
            if (!list?.length) return (parentResolve || resolve)(list);
            for (const item of list) {
                if (item.beGroup && item.children?.length) {
                    this.registerCompNew(item.children, options, resolve);
                } else {
                    // todo 返回都是空字符串,暂时不知道有什么作用
                    item.customModuleName = getConfigToItem(item.style?.configuration);
                    if (item.base?.packageUrl) {
                        if (options.num < options.maxNum) {
                            this.dealVueComp(item)
                                .then(loadNextComp)
                                .catch(loadNextComp);
                            options.num++;
                        } else {
                            options.compQueue.push(item);
                        }
                    }
                }
            }
        });
    }

    async loadComp(list: Array<any>) {
        if (isEmpty(list)) return;

        if (isEqual(this.pageInfo?.pageCards, list)) return;

        const dealList = filterTree(list, (item: any) => {
            if (item.beGroup) {
                if (this.showView(item, item)) {
                    this.triggerAnimateIn(item);
                    return true;
                } else {
                    this.disabledCards.push(item.id);
                    loopItem(item?.children, (it: any) => {
                        this.disabledCards.push(it.id);
                    });
                }
            } else {
                if (item?.base && item.base?.code && (item.parentId || this.showView(item, item))) {
                    this.triggerAnimateIn(item);
                    return true;
                } else {
                    this.disabledCards.push(item.id);
                    return false;
                }
            }
        });

        this.interactions = filter(this.interactions, (item: any) => {
            if (this.disabledCards?.includes(item?.upstream)) {
                return false;
            }
            return true;
        });

        await this.registerCompNew(dealList);

        return dealList;
    }

    async getPage() {
        let res: any = await this.service.get(`/unity/page/detail/${this.pageId}?preview=true`);
        this.ishaving = false;
        this.isChange = true;
        if (!res || res.hasError || !res.result) {
            console.error(res.message);
            this.pageInfo = {};
            this.$emit("loaded");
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
        this.getCardCommand(res.result?.cardCommands);
        if (res.result?.pageCards) res.result.pageCards = await this.loadComp(res.result?.pageCards);
        setTimeout(async () => await dealHook(this.hook?.afterScript, this), 0);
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

    commandMap: { [prop: string]: any } = [];

    async getCardCommand(commandList: any) {
        this.commandMap = commandList
            ?.filter((item: any) => item.status)
            ?.reduce((result: any, item: any) => {
                if (!result[item.cardId]) {
                    result[item.cardId] = [item];
                } else {
                    result[item.cardId].push(item);
                }
                return result;
            }, {});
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
        loopItem(pageInfo?.pageCards, (item: any) => {
            if (!item.beGroup) {
                this.dealItemInteraction(item);
                this.removeStyleData(item);
            }
        });

        this.pageInfo = pageInfo;
        this.$emit("loaded");
    }

    removeStyleData(cardItem: any) {
        const screenGeometry: any = { x: 0, y: 0 };
        if (cardItem.width !== null && cardItem.width !== undefined) screenGeometry.width = cardItem.width;
        if (cardItem.height !== null && cardItem.height !== undefined) screenGeometry.height = cardItem.height;

        const configuration = cardItem.style?.configuration;
        if (Array.isArray(configuration)) {
            const screenStyle = configuration.find((styleItem: any) => styleItem.name === "screen");
            if (screenStyle) {
                screenStyle.x = 0;
                screenStyle.y = 0;
                if (Array.isArray(screenStyle.value)) {
                    screenStyle.value.forEach((styleItem: any) => {
                        if (Object.prototype.hasOwnProperty.call(screenGeometry, styleItem.name)) {
                            styleItem.value = screenGeometry[styleItem.name];
                        }
                    });
                }
            }
            return;
        }

        if (configuration?.screen) {
            Object.assign(configuration.screen, screenGeometry);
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
        await dealHook(this.hook?.preScript, this);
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
        if (!nv) {
            this.resetAnimateState(this.pageInfo?.pageCards || []);
        } else {
            this.resetAnimateState();
        }
        this.loadData(nv);
    }

    @Watch("pageId", { immediate: true })
    async onPage(nv: string) {
        this.resetAnimateState(this.pageInfo?.pageCards || []);
        this.loadData(nv);
    }

    isChange = true;

    @Watch("para", { deep: true })
    async onPara(nv: any) {
        if (nv) {
            this.resetAnimateState(this.pageInfo?.pageCards || []);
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

    animate: { [index: string]: AnimateState } = {};
    animateCleanupTimers: { [index: string]: ReturnType<typeof setTimeout> | null } = {};

    getDefaultAnimate(item: any) {
        const defaultAnimate = reduceConfig(item?.style?.configuration)?.defaultAnimate || {};
        return {
            enabled: defaultAnimate.animate === "open",
            animateIn: defaultAnimate.animateIn || "animate__fadeIn",
            animateOut: defaultAnimate.animateOut || "animate__fadeOut",
            duration: defaultAnimate.animateDuration || "1s"
        };
    }

    getAnimateDuration(item: any) {
        return this.getDefaultAnimate(item).duration;
    }

    triggerAnimateIn(item: any) {
        if (!item?.id) return;
        if (!this.getDefaultAnimate(item).enabled) {
            this.clearAnimateCleanupTimer(item.id);
            this.$delete(this.animate, item.id);
            return;
        }
        this.$set(this.animate, item.id, "in");
        this.scheduleAnimateInCleanup(item);
    }

    resetAnimateState(items: Array<any> = []) {
        Object.keys(this.animateCleanupTimers).forEach(id => this.clearAnimateCleanupTimer(id));
        const nextAnimate: { [index: string]: AnimateState } = {};
        loopItem(items, (item: any) => {
            if (item?.id && this.getDefaultAnimate(item).enabled) {
                nextAnimate[item.id] = "out";
            }
        });
        this.animate = nextAnimate;
    }

    getAnimateState(item: any): AnimateState {
        if (!item?.id) return "idle";
        return this.animate[item.id] || "idle";
    }

    getAnimate(item: any) {
        if (!item) return {};
        const state = this.getAnimateState(item);
        const { enabled, animateIn, animateOut } = this.getDefaultAnimate(item);
        if (!enabled) {
            return {
                animate__animated: false,
                [animateIn]: false,
                [animateOut]: false
            };
        }
        return {
            animate__animated: state !== "idle",
            [animateIn]: state === "in",
            [animateOut]: state === "out"
        };
    }

    clearAnimateCleanupTimer(id: string) {
        const timer = this.animateCleanupTimers[id];
        if (timer) {
            clearTimeout(timer);
            this.animateCleanupTimers[id] = null;
        }
    }

    getAnimateDurationMs(item: any) {
        const duration = String(this.getAnimateDuration(item) || "1s")
            .trim()
            .toLowerCase();
        if (duration.endsWith("ms")) return Number(duration.replace("ms", "")) || 0;
        if (duration.endsWith("s")) return (Number(duration.replace("s", "")) || 0) * 1000;
        return Number(duration) || 1000;
    }

    scheduleAnimateInCleanup(item: any) {
        if (!item?.id) return;
        this.clearAnimateCleanupTimer(item.id);
        const duration = this.getAnimateDurationMs(item);
        this.animateCleanupTimers[item.id] = setTimeout(() => {
            if (this.animate[item.id] === "in") {
                this.$set(this.animate, item.id, "idle");
            }
            this.animateCleanupTimers[item.id] = null;
        }, duration);
    }

    getPara(item: any) {
        return {
            class: ["view-item-layers", this.getAnimate(item)],
            style: { ...this.getModuleStyle(item), "z-index": item.level, "--animate-duration": this.getAnimateDuration(item) },
            key: item.id
            // todo view-group传入data-module会导致getInstance失效
            // "data-module": item.id
        };
    }
}
