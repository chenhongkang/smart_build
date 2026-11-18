import "./screen.scss";
import { debounce } from "lodash-es";

interface ScreenOpts {
    width: number;
    height: number;
    backgroundColor?: string;
    overflow?: string;
    background?: string;
    isDrawerMask?: boolean;
    zoom?: "full" | "width" | "height" | "auto" | "none";
}
export default class Screen {
    w!: number | undefined;
    h!: number | undefined;
    backgroundColor?: string;
    overflow?: string;
    background?: string;
    isDrawerMask?: boolean;
    zoom: "full" | "width" | "height" | "auto" | "none" = "full";
    clientWidth!: number;
    clientHeight!: number;

    public constructor(options?: ScreenOpts) {
        this.reInit(options);
    }

    getBaseWidth() {
        let width = 1920;
        if (screen.width > 2560 && window.innerWidth > 1920) width = window.innerWidth;
        return width;
    }

    getBaseHeight() {
        let height = 1080;
        if (screen.width > 3840 && window.innerHeight > 1080) height = window.innerWidth;
        return height;
    }

    get width() {
        return this.w || this.getBaseWidth();
    }

    get height() {
        return this.h || this.getBaseHeight();
    }

    reInit(options?: ScreenOpts) {
        this.w = options?.width;
        this.h = options?.height;
        this.backgroundColor = options?.backgroundColor || "";
        this.overflow = options?.overflow;
        this.background = options?.background;
        this.isDrawerMask = options?.isDrawerMask ?? true;
        this.zoom = options?.zoom ?? "full";
        this.init();
    }

    public getTransform(zoom: "full" | "width" | "height" | "auto" | "none" = "full", isNeed = false) {
        let scaleX = Number((this.clientWidth / this.width).toFixed(6));
        let scaleY = Number((this.clientHeight / this.height).toFixed(6));

        let screenType;
        switch (zoom) {
            case "full": {
                let hRadio;
                hRadio = this.height / this.clientHeight;
                let newClientWidth = this.width / hRadio;
                screenType = this.clientWidth < newClientWidth ? 1 : 2;
                break;
            }
            case "width": {
                screenType = 2;
                break;
            }
            case "height": {
                screenType = 1;
                break;
            }
            case "auto": {
                screenType = 3;
                break;
            }
        }

        let transform = "none";
        let width, height, overflow;
        if (isNeed) {
            (<any>window).screenScale = 1;
            (<any>window).screenScaleY = 1;
        }
        (<any>window).pw = this.width;
        (<any>window).ph = this.height;
        switch (screenType) {
            case 1:
                transform = `translateZ(0) scale(${scaleY})`;
                width = `${Math.ceil(this.clientWidth / scaleY)}px`;
                height = `${Math.ceil(this.clientHeight / scaleY)}px`;
                overflow = "overflow-y: hidden; overflow-x: auto";
                if (isNeed) {
                    (<any>window).screenScale = scaleY;
                    (<any>window).screenScaleY = scaleY;
                }
                break;
            case 2:
                transform = `translateZ(0) scale(${scaleX})`;
                width = `${Math.ceil(this.clientWidth / scaleX)}px`;
                height = `${Math.ceil(this.clientHeight / scaleX)}px`;
                overflow = "overflow-y: auto; overflow-x: hidden";
                if (isNeed) {
                    (<any>window).screenScale = scaleX;
                    (<any>window).screenScaleY = scaleX;
                }
                break;
            case 3:
                transform = `translateZ(0) scale(${scaleX}, ${scaleY})`;
                width = `${this.width}px`;
                height = `${this.height}px`;
                overflow = "overflow-y: hidden; overflow-x: hidden";
                if (isNeed) {
                    (<any>window).screenScale = scaleX;
                    (<any>window).screenScaleY = scaleY;
                }
                break;
        }

        return { transform, width, height, screenType, overflow };
    }

    protected resize() {
        let id = "screen-resize-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let { transform, width, height, screenType, overflow } = this.getTransform(this.zoom, true);
        let backgroundColor = this.backgroundColor ? `background-color: ${this.backgroundColor};` : "";
        let background = this.background ? `background: ${this.background};` : "";
        let cssTexts = `width: ${width}; height: ${height}; transform-origin: 0 0; transform: ${transform}; ${background} ${backgroundColor}; background-repeat: no-repeat; background-size: cover;`;
        let innerHTML = `#app{${cssTexts}}`;
        let pageCssTexts;
        if (screenType === 1 && parseInt(<string>width) < this.width - 200) pageCssTexts = `width: ${this.width}px`;
        if (pageCssTexts) innerHTML += `#app .app > .page{${pageCssTexts}}`;
        if (this.overflow) innerHTML += `#app ${this.overflow}{${overflow}}`;
        style.innerHTML = innerHTML;
        document.body.appendChild(style);
    }

    protected getPopupsCssTexts() {
        let { transform } = this.getTransform();
        let placements = ["top", "topLeft", "topRight", "right", "rightTop", "rightBottom", "bottom", "bottomLeft", "bottomRight", "left", "leftTop", "leftBottom"];
        let transformPopups = [];
        for (const placement of placements) {
            let transformOrigin = "";
            switch (placement) {
                case "top":
                    transformOrigin = "center bottom";
                    break;
                case "topLeft":
                    transformOrigin = "left bottom";
                    break;
                case "topRight":
                    transformOrigin = "right bottom";
                    break;
                case "right":
                    transformOrigin = "left center";
                    break;
                case "rightTop":
                    transformOrigin = "left top";
                    break;
                case "rightBottom":
                    transformOrigin = "left bottom";
                    break;
                case "bottom":
                    transformOrigin = "center top";
                    break;
                case "bottomLeft":
                    transformOrigin = "left top";
                    break;
                case "bottomRight":
                    transformOrigin = "right top";
                    break;
                case "left":
                    transformOrigin = "right center";
                    break;
                case "leftTop":
                    transformOrigin = "right top";
                    break;
                case "leftBottom":
                    transformOrigin = "right bottom";
                    break;
            }
            transformPopups.push({ name: placement, value: `transform-origin: ${transformOrigin}; transform: ${transform};` });
        }

        return transformPopups;
    }

    protected resizePopups() {
        let id = "ant-popups-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let popupsCssTexts = this.getPopupsCssTexts();
        style.innerHTML = "";
        for (const placement of popupsCssTexts) {
            style.innerHTML += `.ant-popover-placement-${placement.name} .ant-popover-content{${placement.value}}`;
        }
        document.body.appendChild(style);
    }

    protected getModalCssTexts() {
        let { transform } = this.getTransform();
        let transformOrigin = "center top";
        return `transform-origin: ${transformOrigin}; transform: ${transform};`;
    }

    protected resizeModal() {
        let id = "ant-modal-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let popupsCssTexts = this.getModalCssTexts();
        style.innerHTML = `.ant-modal .ant-modal-content{${popupsCssTexts}}`;
        document.body.appendChild(style);
    }

    protected getSelectCssTexts() {
        let { transform } = this.getTransform();
        let transformOrigin = "left top";
        return `transform-origin: ${transformOrigin}; transform: ${transform}; animation: none;`;
    }

    getAnimation() {
        return `@keyframes antSlideUpInHzl {
            0% {
                opacity: 0
            }

            to {
                opacity: 1
            }
        }
        @keyframes antSlideUpOutHzl {
            0% {
                opacity: 1
            }

            to {
                opacity: 0
            }
        }`;
    }

    protected resizeSelect() {
        let id = "ant-select-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let cssTexts = this.getSelectCssTexts();
        style.innerHTML = `.ant-select-dropdown{${cssTexts}}`;
        style.innerHTML += this.getAnimation();
        document.body.appendChild(style);
    }

    protected getDrawerCssTexts() {
        let { transform } = this.getTransform();
        let placements = ["top", "right", "bottom", "left"];
        let transformDrawer = [];
        for (const placement of placements) {
            let transformOrigin = "";
            let height = 100;
            let width = 100;
            let value = Math.ceil(100 / (<any>window).screenScale);
            switch (placement) {
                case "top":
                    transformOrigin = "left top";
                    width = value;
                    break;
                case "right":
                    transformOrigin = "right top";
                    height = value;
                    break;
                case "bottom":
                    transformOrigin = "left bottom";
                    width = value;
                    break;
                case "left":
                    transformOrigin = "left top";
                    height = value;
                    break;
            }
            transformDrawer.push({ name: placement, value: `transform-origin: ${transformOrigin}; transform: ${transform}; width: ${width}%; height: ${height}%` });
        }

        return transformDrawer;
    }

    protected resizeDrawer() {
        let id = "ant-drawer-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        if (this.isDrawerMask) {
            let drawerCssTexts = this.getModalCssTexts();
            let value = Math.ceil(100 / (<any>window).screenScale);
            style.innerHTML = `.ant-drawer .ant-drawer-content{${drawerCssTexts} width: 100%; height: ${value}%}`;
        } else {
            let drawerCssTexts = this.getDrawerCssTexts();
            style.innerHTML = "";
            for (const placement of drawerCssTexts) {
                style.innerHTML += `.ant-drawer.ant-drawer-${placement.name} .ant-drawer-content{${placement.value}}`;
            }
        }
        document.body.appendChild(style);
    }

    protected getWKSelectCssTexts(scale: number) {
        let { transform } = this.getTransform();
        const rightPercentage = scale < 0.8 ? "96%" : `${scale * 100}%`;
        const xOffset = scale > 1 ? "left" : `${rightPercentage}`;
        let transformOrigin = `${xOffset} top`;
        return `transform-origin: ${transformOrigin} !important; transform: ${transform};`;
    }

    protected resizeWKSelect() {
        let id = "wk-select-dropdown-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let wKSelectCssTexts = this.getWKSelectCssTexts((<any>window).screenScale);
        style.innerHTML = `.wk-select-dropdown.wk-select-dropdown-transfer{${wKSelectCssTexts}}`;
        document.body.appendChild(style);
    }

    protected resizeSubMenu() {
        let id = "ant-menu-submenu-popup-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let cssTexts = this.getSelectCssTexts();
        style.innerHTML = `.ant-menu-submenu-popup{${cssTexts}}`;
        document.body.appendChild(style);
    }

    protected getCascaderCssTexts() {
        let { transform } = this.getTransform();
        let transformOrigin = "0 0";
        return `transform-origin: ${transformOrigin}; transform: ${transform};`;
    }

    protected resizeCascader() {
        let id = "ant-cascader-hzl";
        let style = document.querySelector(`#${id}`);
        if (!style) {
            style = document.createElement("style");
            style.id = id;
        }
        let cssTexts = this.getCascaderCssTexts();
        style.innerHTML = `.ant-cascader-menus{${cssTexts}}`;
        style.innerHTML += this.getAnimation();
        document.body.appendChild(style);
    }

    protected resizeAll() {
        this.clientWidth = document.documentElement.clientWidth;
        this.clientHeight = document.documentElement.clientHeight;
        this.resize();
        this.resizePopups();
        this.resizeModal();
        this.resizeDrawer();
        this.resizeWKSelect();
        this.resizeSelect();
        this.resizeCascader();
        this.resizeSubMenu();
    }

    protected handleResizeEvent = debounce(this.resizeAll, 30).bind(this);

    protected remove() {
        window.removeEventListener("resize", this.handleResizeEvent, false);
        // todo：这样应该不能清除事件绑定
        window.removeEventListener("beforeunload", this.remove.bind(this), false);
    }

    protected init() {
        window.addEventListener("resize", this.handleResizeEvent, false);
        window.addEventListener("beforeunload", this.remove.bind(this), false);
        this.resizeAll();
    }
}
