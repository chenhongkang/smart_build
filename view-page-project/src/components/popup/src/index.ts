import { getAppScale } from "@/common/utils/function";
import { renderRecord } from "javascriptx";
import { forIn, isEmpty, isNumber, split } from "lodash-es";
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import ContentView from "../content";
import "./index.scss";
export interface InfoDa {
    [index: string]: any;
    id: string;
    positionType?: string;
    popupWidth?: number;
    popupHeight?: number;
    popupX?: number | "";
    popupY?: number | "";
    popupPositionType?: "left" | "right" | "center" | "custom";
    popupUrl?: string;
    animateIn?: string;
    animateOut?: string;
    popupClose?: string;
    popupCloseColor?: string;
    isForever?: boolean;
    renderComponent?: {
        props: {
            [index: string]: any;
            is: string | typeof Vue;
        };
        on: any;
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ContentView }
};

@WithRender
@Component(componentOpts)
export default class Popup extends Vue {
    @Prop() info!: InfoDa;
    @Prop() para!: any;
    @Prop() paraStr!: string;
    @Prop() cbPara!: any;
    infoData: InfoDa = {
        id: "test1",
        popupWidth: 400,
        popupHeight: 300,
        popupX: 20,
        popupY: 20,
        popupPositionType: "custom",
        popupUrl: ""
    };
    screen: any = null;
    fullScreen = false;
    isLoaded = false;
    isShow = false;
    isShowPopup = false;
    showLevel = 0;
    level = 1000;

    get renderComponent() {
        return this.infoData?.renderComponent;
    }

    get animateIn() {
        return this.infoData?.animateIn;
    }

    get animateOut() {
        return this.infoData?.animateOut;
    }

    get zIndex() {
        return this.level + this.showLevel;
    }

    get popupType() {
        return this.infoData?.popupType;
    }

    get isComponent() {
        return this.popupType === "exist";
    }

    get iframeUrl() {
        let url = renderRecord(this.infoData?.popupUrl || "", { ...(<any>window).globalPara, ...this.para }, { startString: "{", stopString: "}" });
        if (!url) return "";
        if (!this.paraStr) return url;
        return url.includes("?") ? `${url}&${this.paraStr}` : `${url}?${this.paraStr}`;
    }

    get popupPage() {
        return this.infoData?.popupPage || "";
    }

    get full() {
        if (this.infoData?.hasOwnProperty("popupFunction")) return this.infoData?.popupFunction === "drag";
        return this.infoData?.popupStyleFullScreen;
    }

    get openDrag() {
        const { popupFunction } = this.infoData;
        return popupFunction === "drag";
    }

    get dragStyle() {
        const { dragHeight } = this.infoData;
        return {
            position: "absolute",
            height: `${dragHeight || 20}px`,
            background: "transparent",
            zIndex: 2,
            cursor: "move"
        };
    }

    get mask() {
        if (this.infoData?.hasOwnProperty("popupFunction")) return this.infoData?.popupFunction === "mask";
        return this.infoData?.popupStyleMask;
    }

    get closeBtnEnable() {
        return this.infoData?.closeBtnEnable === false ? false : true;
    }

    get closeIcon() {
        return this.infoData?.popupCloseIcon || this.infoData?.popupClose;
    }

    get closeColor() {
        return this.infoData?.popupCloseIconColor || this.infoData?.popupCloseColor;
    }

    get closefontSize() {
        return this.infoData?.popupCloseIconSize ?? 20;
    }

    get closeStyle() {
        let right = this.closefontSize ? this.infoData?.popupCloseIconX || 0 : 0;
        let top = this.closefontSize ? this.infoData?.popupCloseIconY || 0 : 0;
        let width = (this.closefontSize ?? 40) + "px";
        let height = (this.closefontSize ?? 34) + "px";
        return {
            color: this.closeColor,
            fontSize: this.closefontSize + "px",
            top: top + "px",
            right: right + "px",
            width,
            height,
            lineHeight: height
        };
    }

    get positionType() {
        return this.infoData?.popupPositionType;
    }

    get position() {
        let { popupWidth, popupHeight, popupX, popupY } = this.infoData || {};
        return { width: popupWidth, height: popupHeight, x: popupX, y: popupY };
        // start 兼容老配置 未来可以删掉
        // let { popupWidth, popupHeight, popupX, popupY, width, height, x, y } = this.infoData || {};
        // return { width: width || popupWidth, height: height || popupHeight, x: x || popupX, y: y || popupY };
        // end
    }

    get pageCompare() {
        let { width, height } = this.position;
        if (width && height) {
            return (<any>this.window).pw > 1.5 * width || (<any>this.window).ph > 1.5 * height;
        }
        return true;
    }

    get drag() {
        let isDrag = this.infoData?.popupStyleDrag;
        if (this.infoData?.hasOwnProperty("popupFunction")) isDrag = this.infoData?.popupFunction === "drag";
        return isDrag && !this.fullScreen && this.pageCompare && !this.mask;
    }

    get pointEvent() {
        if (this.infoData?.hasOwnProperty("pointEventOpen")) return this.infoData?.pointEventOpen === "open";
        return this.infoData?.pointEvent;
    }

    get popupBody(): HTMLDivElement {
        return <HTMLDivElement>this.$refs?.popupBody;
    }

    getHeaderRefList(): HTMLDivElement[] {
        return [this.$refs.dragDiv as HTMLDivElement, this.$refs.closeBtnDiv as HTMLDivElement].filter(Boolean);
    }

    get popupBox(): HTMLDivElement {
        return <HTMLDivElement>this.$refs?.popupBox;
    }

    get verifyPic() {
        let regular = /\.(png|jpg|gif|svg|jpeg|webp)$/;
        let url = split(this.iframeUrl, "?", 1);
        return regular.test(url?.[0]);
    }

    get style() {
        let keys: any = { x: "left", y: "top", yb: "bottom", xr: "right", width: "width", height: "height" };
        let screen: any = {};
        if (!this.screen) return screen;
        forIn(this.screen, (value: number, key: string) => {
            let curKey = keys[key];
            if (isNumber(value) && curKey) screen[curKey] = value + "px";
            if (key === "width") screen["--widthHalf"] = Math.ceil(value / 2) + "px";
        });
        return screen;
    }

    get maskStyle() {
        const viewEl = <HTMLDivElement>document.querySelector(".view-box");
        if (!viewEl) return {};
        return {
            width: viewEl.offsetWidth + "px",
            height: viewEl.offsetHeight + "px"
        };
    }

    get window() {
        return <Window>window.top;
    }

    @Watch("info", { immediate: true })
    onInfo(nv: any) {
        if (isEmpty(nv)) return;
        this.infoData = { ...this.infoData, ...nv };
        this.fullScreen = nv.fullScreen;
        this.setScreen();
    }

    setScreen(screen?: any) {
        if (this.fullScreen) {
            this.screen = { yb: 0, xr: 0, x: 0, y: 0 };
        } else {
            let { width, height, x, y } = screen || this.position;
            this.screen = { width, height, x, y };
        }
    }

    change(level: number) {
        this.showLevel = level;
    }

    hideCmpCb(id?: string) {
        forIn(this.cbPara, val => val?.(id || this.info?.id));
    }

    @Watch("info.id")
    onInfoId(nv: string, ov: string) {
        if (this.isComponent) {
            this.hideCmpCb(ov);
        }
    }

    onLoaded() {
        this.isLoaded = true;
    }

    show() {
        this.isShow = true;
        if (this.animateIn) {
            this.$nextTick(() => (this.isShowPopup = true));
        } else {
            this.isShowPopup = true;
        }
    }

    hide() {
        this.isShowPopup = false;
        this.isLoaded = false;
        if (this.animateOut) {
            setTimeout(() => {
                if (!this.isShowPopup) {
                    this.isShow = false;
                }
            }, 1000);
        } else {
            this.isShow = false;
        }
        this.hideCmpCb();
    }

    handleEffect(evt: any, callback: Function) {
        if (this.pointEvent) {
            this.getHeaderRefList().forEach(it => {
                it.style.pointerEvents = "none";
            });
            const dom = document.elementsFromPoint(evt.pageX, evt.pageY);
            const evtObj = document.createEvent("Events");
            evtObj.initEvent("click", true, false);
            dom?.[0]?.dispatchEvent(evtObj);
            setTimeout(() => {
                this.getHeaderRefList().forEach(it => {
                    it.style.pointerEvents = "auto";
                });
            }, 100);
        }
        callback?.();
    }

    immediateHide() {
        this.isShowPopup = false;
        this.isShow = false;
        // 由外部传参展示弹窗时，关闭不需要修改isLoaded
        if (!this.renderComponent) {
            this.isLoaded = false;
        }
    }

    close() {
        this.$nextTick(() => {
            this.$el.remove();
            this.$destroy();
        });
    }

    onFullScreen() {
        this.fullScreen = !this.fullScreen;
        this.setScreen();
    }

    dealRequired() {
        if (this.isComponent) {
            if (!this.popupPage) console.error("传参有误，请查询弹窗Id！");
        } else {
            if (!this.iframeUrl) console.error("传参有误，请查询弹窗url！");
        }
    }

    mounted() {
        if (!this.renderComponent) this.dealRequired();
    }

    isMove = false;
    move = { sx: 0, sy: 0, x: 0, y: 0 };

    get scale() {
        return getAppScale();
    }

    mousemove(evt: any) {
        const { scaleX, scaleY } = this.scale;
        if (this.drag && this.isMove) {
            let x = this.move.x + (evt.clientX - this.move.sx) / scaleX;
            let y = this.move.y + (evt.clientY - this.move.sy) / scaleY;
            let minL = 0 - this.popupBox.offsetWidth / 2;
            if (x < minL) x = minL;
            let minT = 0;
            if (y < minT) y = minT;
            let maxL = this.window.document.documentElement.clientWidth / scaleX - this.popupBox.offsetWidth / 2;
            if (x > maxL) x = maxL;
            let maxT = this.window.document.documentElement.clientHeight / scaleY - this.popupBox.offsetHeight / 2;
            if (y > maxT) y = maxT;
            this.popupBox.style.left = x + "px";
            this.popupBox.style.top = y + "px";
        }
    }

    onMousedown(evt: any) {
        if (this.drag) {
            this.move.sx = evt.clientX;
            this.move.sy = evt.clientY;
            this.move.x = this.popupBox.offsetLeft;
            this.move.y = this.popupBox.offsetTop;
            this.isMove = true;
            this.window.document.onselectstart = function() {
                return false;
            };
            this.window.document.ondragstart = function() {
                return false;
            };
            this.window.document.addEventListener("mousemove", this.mousemove, true);
            this.window.document.addEventListener("mouseup", this.mouseUp, { once: true });
        }
    }

    mouseUp() {
        this.isMove = false;
        this.window.document.removeEventListener("mousemove", this.mousemove, true);
        this.window.document.onselectstart = null;
        this.window.document.ondragstart = null;
    }
}
