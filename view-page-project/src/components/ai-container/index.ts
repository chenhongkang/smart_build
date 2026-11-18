import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { forEach, isNil, mergeWith } from "lodash-es";
import { copyToClipboard, reduceConfig, mergeWithArray } from "@/common/utils/function";
import { marked } from "marked";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

interface Command {
    id: string;
    name: string;
    content: string;
    modelId: string;
    modelName: string;
    typeName: string;
    typeId: string;
    status: number;
    imageUrl: string;
}

interface Talk {
    id: string;
    content: string;
    type: "user" | "ai";
}

type AiTalk = Talk & {
    isEnd: boolean;
    command: Command;
};

type RenderType = "vif" | "vshow";

type AnimationConfig = {
    in: string;
    out: string;
    duration: string;
    enabled: boolean;
};

const defaultAnimation = {
    in: "animate__fadeIn",
    out: "animate__fadeOut",
    duration: "1s",
    enabled: false
};

const interactionAnimation = {
    in: "animate__fadeIn",
    out: "animate__fadeOut",
    duration: "1s",
    enabled: true
};

@WithRender
@Component(componentOpts)
export default class AiContainer extends Vue {
    @Prop({ default: () => ({}) })
    commandMap!: { [prop: string]: Array<Command> };
    @Prop({ default: () => ({}) })
    cardInfo!: any;
    @Prop({ default: true })
    beHidden!: any;
    @Prop({ default: () => [] })
    onInteraction!: Array<any>;

    hide = true;
    renderType: RenderType = this.getRenderType();
    shouldRender = this.renderType === "vshow" || !this.hide;
    shouldShow = !this.hide;
    // renderType: RenderType = "vshow";
    animation: AnimationConfig = { ...defaultAnimation };
    offsetX: number = 0;
    offsetY: number = 0;
    isDetailShow = false;
    showInstructionList = true;

    curAiTalk = {} as AiTalk;
    talkList: Array<Talk> = [];

    swiperOption = {
        mousewheel: false,
        navigation: {
            prevEl: ".swiper-button-prev",
            nextEl: ".swiper-button-next"
        },
        direction: "horizontal",
        slidesPerColumnFill: "row",
        slidesPerView: 3,
        slidesPerColumn: 2,
        spaceBetween: 8,
        autoplay: false
    };

    aiOperateList = [
        {
            name: "reportCommand",
            text: "数字人播报"
        },
        {
            name: "reloadCommand",
            text: "重新生成"
        }
    ];

    controller: AbortController | null = null;
    currentChild: any = null;
    isSlotRootPointerEventsNone = false;
    childWatchStops: Array<() => void> = [];
    hasInitCardEventBus = false;
    isAnswer = false;

    interactionFuncList: Array<Function> = [];

    get visible() {
        return this.shouldShow;
    }

    get enterActiveClass() {
        if (this.animation.enabled && this.animation.in) {
            return `animate__animated ${this.animation.in}`;
        }
        return "";
    }

    get leaveActiveClass() {
        if (this.animation.enabled && this.animation.out) {
            return `animate__animated ${this.animation.out}`;
        }
        return "";
    }

    get animationStyle() {
        return {
            "--animate-duration": this.animation.duration || defaultAnimation.duration
        };
    }

    get aiPosClass() {
        return [window.innerWidth / 2 > this.offsetX ? "right" : "left", window.innerHeight / 2 > this.offsetY ? "bottom" : "top"];
    }

    get commandList() {
        const { slidesPerView, slidesPerColumn } = this.swiperOption;
        const commandNum = slidesPerView * slidesPerColumn;
        const commandList = this.commandMap?.[this.cardInfo.id] || [];
        if (commandNum > commandList.length) {
            return commandList.concat(new Array(commandNum - commandList.length).fill({ isEmpty: true }));
        }
        return commandList;
    }

    get hasCommand() {
        return this.commandMap?.[this.cardInfo.id];
    }

    get containerTransformStyle() {
        const config = reduceConfig(this.cardInfo?.style?.configuration) || {};
        const rotationConfig = config.rotation3D || {};
        const { rotateX, rotateY, rotateZ } = rotationConfig;
        const hasRotateConfig = config.rotation || [rotateX, rotateY, rotateZ].some(value => !isNil(value) && value !== "");
        if (!hasRotateConfig) return {};
        return {
            width: "100%",
            height: "100%",
            transform: `perspective(1000px) rotateX(${Number(rotateX) || 0}deg) rotateY(${Number(rotateY) || 0}deg) rotateZ(${Number(rotateZ) || 0}deg)`,
            transformStyle: "preserve-3d"
        };
    }

    @Watch("beHidden", { immediate: true })
    onBeHiddenChange(nv: boolean) {
        const hideChanged = this.hide !== nv;
        this.hide = nv;
        if (hideChanged) {
            this.syncVisibilityState(nv);
        }
    }

    @Watch("cardInfo", { immediate: true, deep: true })
    onCardInfoChange() {
        this.syncRenderType(this.getRenderType());
    }

    @Watch("hide")
    onHideChange(nv: boolean) {
        this.syncVisibilityState(nv);
        this.$emit("hideChange", nv);
    }

    @Watch("visible")
    onVisibleChange(nv: boolean) {
        if (!nv) {
            this.hideAiDetail();
            return;
        }
        this.$nextTick(() => {
            this.updateContainerPosition();
            this.syncSlotRootPointerEvents();
        });
    }

    created() {
        this.onEventBus();
    }

    mounted() {
        this.$nextTick(() => {
            this.updateContainerPosition();
        });
    }

    beforeDestroy() {
        this.stopChildWatchers();
    }

    onEventBus() {
        forEach(this.onInteraction, (item: any) => {
            const interactionFunc = (data: any, opts: any) => {
                this.handleEventBus(item, data, opts);
            };
            this.interactionFuncList.push(interactionFunc);
            this.$bus.$on(item.id, interactionFunc, this);
        });
    }

    reInitEventBus() {
        forEach(this.onInteraction, (item: any, index: number) => {
            this.$bus.$off(item.id, this.interactionFuncList[index], this);
        });
        this.interactionFuncList = [];
        this.onEventBus();
    }

    // 子组件挂载时，获取子组件实例
    registerChild(child: Vue | Vue[] | null) {
        if (Array.isArray(child)) {
            this.currentChild = (child[0] as Vue) || null;
        } else {
            this.currentChild = child;
        }
        this.$nextTick(() => {
            this.syncSlotRootPointerEvents();
        });
    }

    handleEventBus(item: any, data: any, opts: any) {
        if (item.action === "component") {
            const isShowHideMode = item.componentMode === "show/hide";
            const isSingleMode = ["show", "hide"].includes(item.componentMode);
            if (isShowHideMode) {
                this.hide = !this.hide;
            } else if (isSingleMode) {
                this.hide = opts?.hasOwnProperty("tab") ? !opts.tab : !(item.componentMode === "show");
            }
            this.syncAnimation(
                {
                    in: item.animateIn,
                    out: item.animateOut,
                    duration: item.animateDuration,
                    enabled: item.animate !== "close"
                },
                interactionAnimation
            );
            if (this.hide) return;
            const shouldSkipDownstream = (isShowHideMode || isSingleMode) && item.downstreamShowHideRequest === "noShowHideTouch";
            if (shouldSkipDownstream) return;
            this.$nextTick(() => {
                if (!this.currentChild) return;
                this.currentChild.paramInteraction = mergeWith({}, this.currentChild.paramInteraction, data, mergeWithArray);
                this.currentChild.hide = this.hide;
                if (item.event === "click") {
                    this.currentChild.dealTypeInteraction?.(item);
                } else if (item.event === "success") {
                    this.currentChild.dealTypeInteraction?.(item, data);
                }
            });
        }
    }

    getRenderType() {
        return reduceConfig(this.cardInfo?.style.configuration)?.renderType?.type || "vshow";
    }

    stopChildWatchers() {
        this.childWatchStops.forEach(stop => stop());
        this.childWatchStops = [];
    }

    getOuterAnimationShell() {
        const containerDom = this.$refs["aiContainer"];
        const rootEl = containerDom instanceof HTMLElement ? containerDom : this.$el instanceof HTMLElement ? this.$el : null;
        return rootEl?.closest(".view-item-layers") as HTMLElement | null;
    }

    syncRenderType(value: RenderType) {
        const nextRenderType = value === "vif" ? "vif" : "vshow";
        if (this.renderType === nextRenderType) return;
        this.renderType = nextRenderType;
        if (this.renderType === "vshow") {
            this.shouldRender = true;
            this.shouldShow = !this.hide;
            return;
        }
        this.shouldRender = !this.hide;
        this.shouldShow = !this.hide;
    }

    syncVisibilityState(hidden: boolean) {
        if (this.renderType === "vshow") {
            this.shouldRender = true;
            this.shouldShow = !hidden;
            return;
        }
        if (hidden) {
            this.shouldShow = false;
            return;
        }
        this.shouldRender = true;
        this.$nextTick(() => {
            if (this.renderType === "vif" && !this.hide) {
                this.shouldShow = true;
            }
        });
    }

    onContainerAfterLeave() {
        if (this.renderType === "vif" && this.hide) {
            this.shouldRender = false;
        }
    }

    syncAnimation(value?: Partial<AnimationConfig>, fallback: AnimationConfig = defaultAnimation) {
        const enabled = typeof value?.enabled === "boolean" ? value.enabled : fallback.enabled;
        this.animation = {
            enabled,
            in: typeof value?.in === "string" && value.in ? value.in : fallback.in,
            out: typeof value?.out === "string" && value.out ? value.out : fallback.out,
            duration: typeof value?.duration === "string" && value.duration ? value.duration : fallback.duration
        };
    }

    getCurrentChildRootElement(): HTMLElement | null {
        const rootEl = this.currentChild?.$el;
        return rootEl instanceof HTMLElement ? rootEl : null;
    }

    syncTransitionDuration(el: Element) {
        if (!(el instanceof HTMLElement)) return;
        this.$nextTick(() => {
            el.style.setProperty("--animate-duration", this.animation.duration || defaultAnimation.duration);
        });
    }

    syncSlotRootPointerEvents() {
        const rootEl = this.getCurrentChildRootElement();
        const nextValue = rootEl ? window.getComputedStyle(rootEl).pointerEvents === "none" : false;
        this.isSlotRootPointerEventsNone = nextValue;
    }

    updateContainerPosition() {
        const containerDom = this.$refs["aiContainer"] as HTMLElement;
        if (!containerDom) return;
        const { left, top } = containerDom.getBoundingClientRect();
        this.offsetX = left;
        this.offsetY = top;
    }

    showAiDetail() {
        this.isDetailShow = true;
    }

    hideAiDetail() {
        this.isDetailShow = false;
    }

    triggerInstructionList(status: boolean) {
        this.showInstructionList = status;
    }

    selectCommand(command: Command) {
        if (this.isAnswer) {
            this.$message.warning("请等待当前指令回答完成");
            return;
        }
        this.triggerInstructionList(false);
        this.addUserTalk(command);
        this.handleAiTalk(command);
    }

    addUserTalk(command: Command) {
        this.talkList.push({
            id: String(this.talkList.length + 1),
            content: `已选择指令<span>${command.name}</span>`,
            type: "user"
        });
    }

    async handleAiTalk(command: Command) {
        this.curAiTalk = {
            id: String(this.talkList.length + 1),
            content: "加载中...",
            type: "ai",
            isEnd: false,
            command
        };
        this.talkList.push(this.curAiTalk);
        const { modelId, content } = command;
        const modelInfo = await this.getModelInfo(modelId);
        const appId = await this.getAppId(modelInfo.apiKey);
        const chatId = await this.getChatId(appId, modelInfo.apiKey);
        this.sendMessage(content, chatId, modelInfo.apiKey);
    }

    async getModelInfo(modelId: string) {
        const res: any = await this.service.get(`/unity/large-model/info/${modelId}`);
        if (!res || res.hasError) {
            this.$message.error("获取模型信息失败");
            this.curAiTalk.content = "获取模型信息失败";
            this.curAiTalk.isEnd = true;
            this.isAnswer = false;
            return;
        }
        return res.result;
    }

    async getAppId(apiKey: string) {
        const res: any = await this.service.get("/unity/api/chat/application/profile", {
            headers: {
                apiKey: `Bearer ${apiKey}`
            }
        });
        if (!res || !res.result) {
            this.$message.error("获取大模型id失败");
            this.curAiTalk.content = "获取大模型id失败";
            this.curAiTalk.isEnd = true;
            this.isAnswer = false;
            return;
        }
        return res.result?.id || "";
    }

    async getChatId(modelId: string, apiKey: string) {
        const res: any = await this.service.get(`/unity/api/chat/application/${modelId}/chat/open`, {
            headers: {
                apiKey: `Bearer ${apiKey}`
            }
        });
        if (!res || !res.result) {
            this.$message.error("获取会话id失败");
            this.curAiTalk.content = "获取会话id失败";
            this.curAiTalk.isEnd = true;
            this.isAnswer = false;
            return;
        }
        return res.result?.data || "";
    }

    async sendMessage(message: string, chatId: string, apiKey: string) {
        const params = {
            message,
            re_chat: false,
            stream: true,
            form_data: {}
        };
        this.controller = new AbortController();
        this.isAnswer = true;
        await this.service
            .post(`/unity/api/chat/application/chat_message/${chatId}`, params, {
                headers: {
                    apiKey: `Bearer ${apiKey}`
                },
                responseType: "stream",
                signal: this.controller.signal,
                onDownloadProgress: progressEvent => {
                    const data = progressEvent.event.target.responseText;
                    const events = data.split("\n\n").filter(Boolean);
                    const eventData = events.reduce((res: string, eventItem: string) => {
                        try {
                            const { content } = JSON.parse(eventItem.replace("data:", ""));
                            res = res + content;
                            return res;
                        } catch (e) {
                            return res;
                        }
                    }, "");
                    const isEnd = events.some((eventItem: string) => {
                        try {
                            const { is_end } = JSON.parse(eventItem.replace("data:", ""));
                            return is_end;
                        } catch (e) {
                            return false;
                        }
                    });
                    this.curAiTalk.content = marked.parse(eventData);
                    this.curAiTalk.isEnd = isEnd;
                    this.isAnswer = !isEnd;
                    this.$nextTick(() => {
                        this.toScrollBottom();
                    });
                }
            })
            .catch(() => {
                this.curAiTalk.content = "连接超时";
                this.curAiTalk.isEnd = true;
                this.isAnswer = false;
            });
    }

    toScrollBottom() {
        (this.$refs["scrollContainer"] as HTMLElement).scrollTop = (this.$refs["scrollContainer"] as HTMLElement).scrollHeight;
    }

    handleAiOperate(operateItem: { name: string; text: string }, talkItem: Talk) {
        (this as any)[operateItem.name]?.(talkItem);
    }

    reselectCommand() {
        this.triggerInstructionList(true);
        this.$nextTick(() => {
            this.toScrollBottom();
        });
    }

    reloadCommand(talkItem: AiTalk) {
        this.selectCommand(talkItem.command);
        this.$nextTick(() => {
            this.toScrollBottom();
        });
    }

    reportCommand(talkItem: AiTalk) {
        this.$bus.$emit("caption-player:speak", talkItem.content);
    }

    copyCommand(talkItem: Talk) {
        try {
            copyToClipboard(talkItem.content);
            this.$message.success("内容已复制到剪贴板");
        } catch (e) {
            this.$message.error("复制内容失败，请手动复制");
        }
    }
}
