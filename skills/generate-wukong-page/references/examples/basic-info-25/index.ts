import { Component, Vue, Watch } from "vue-property-decorator";
import { isEmpty } from "lodash-es";
import { getPicUrl } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import CountupNumber from "@/components/countup-number";
import "./index.scss";
import align from "./directive/align";
import BaseComponent from "@/common/mixins/component";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { CountupNumber },
};

Vue.directive("align", align);

@WithRender
@Component(componentOpts)
class BasicInfo25 extends BaseComponent {
    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;

    static async loadStaticMeta() {
        if (this.staticMetaLoaded) {
            return {
                staticConfig: this.staticConfig,
                staticData: this.staticData,
                staticInteraction: this.staticInteraction,
            };
        }
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import(/* webpackChunkName: "settings" */ "./config/settings.json"),
                import(/* webpackChunkName: "data" */ "./config/data.json"),
                import(/* webpackChunkName: "interaction" */ "./config/interaction.json"),
            ])
                .then(([settings, data, interaction]) => {
                    this.staticConfig = settings.default || settings;
                    this.staticData = data.default || data;
                    this.staticInteraction = interaction.default || interaction;
                    this.staticMetaLoaded = true;
                    return {
                        staticConfig: this.staticConfig,
                        staticData: this.staticData,
                        staticInteraction: this.staticInteraction,
                    };
                })
                .finally(() => {
                    this.staticMetaLoading = null;
                });
        }
        return this.staticMetaLoading;
    }
    getConfigs = getConfigs;
    static getConfigs: (config: { configuration: any[] }) => any;
    tempData: any = [];
    reloadFlag = true;
    hovered: boolean = false;
    hoverName: string | null = null;
    currentSelectName: string = "";
    countupOptions: any = {
        duration: 2, // 持续时间
        useEasing: true, // ease animation
    };
    option: any = {
        direction: this.swiper?.direction || "horizontal",
        spaceBetween: 0,
        slidesPerView: this.swiper?.row || 4,
        slidesPerColumn: this.swiper?.column || 1,
        autoplay: {
            delay: 5000,
            disableOnInteraction: false,
        },
        observer: true,
        observeParents: true,
    };
    get parsedConfig() {
        return this.config ? getConfigs(this.config) : {};
    }

    get swiper() {
        return this.parsedConfig?.swiper;
    }

    get bgOption() {
        return this.parsedConfig?.bgOption;
    }

    get itemBgOption() {
        return this.parsedConfig?.itemBgOption;
    }

    get decrationOption() {
        return this.parsedConfig?.decrationOption;
    }

    get titleOption() {
        return this.parsedConfig?.titleOption;
    }

    get infoOption() {
        return this.parsedConfig?.infoOption;
    }

    get percentOption() {
        return this.parsedConfig?.percentOption;
    }

    get tendencyOption() {
        return this.parsedConfig?.tendencyOption;
    }

    get selectOption() {
        return this.parsedConfig?.selectOption;
    }

    get hoverOption() {
        return this.parsedConfig?.hoverOption;
    }

    

    @Watch("swiper", { immediate: true, deep: true })
    onChange() {
        this.option = {
            ...this.option,
            direction: this.swiper?.direction,
            slidesPerView: this.swiper?.direction === "horizontal" ? this.swiper?.column : this.swiper?.row,
            slidesPerColumn: this.swiper?.direction === "horizontal" ? this.swiper?.row : this.swiper?.column,
            slidesPerGroup: this.swiper?.direction === "horizontal" ? this.swiper?.column : this.swiper?.row,
            spaceBetween: this.swiper?.space,
            autoplay: this.swiper?.isLoop
                ? {
                      delay: this.swiper?.time,
                      disableOnInteraction: false,
                  }
                : false,
        };
        this.updateSwiper();
    }

    resetLayout() {
        const grids = this.swiper.column * this.swiper.row;
        const cardData = this.cardData.filter((item: any) => !item.isEmpty);
        const nums = cardData.length;
        if (nums < grids && nums !== 0) {
            let add = new Array(grids - nums).fill({ isEmpty: true });
            this.cardData = cardData.concat(add);
        }
    }

    initDataHook() {
        this.handleCardDataLoaded();
    }

    handleCardDataLoaded() {
        this.tempData = this.cardData;
        this.updateSwiper();
        const defaultSelectItem = this.cardData.find((g: any) => g.default);
        if (this.pageType === "create" || defaultSelectItem) {
            this.onClick(defaultSelectItem || this.cardData[0]);
        }
    }

    updateSwiper() {
        this.resetLayout();
        // create为配置模式，空字符串为开发模式
        ["create", ""].includes(this.pageType) ? this.createUpdate() : this.viewUpdate();
    }

    viewUpdate() {
        if (this.$refs.mySwiper && (<any>this.$refs.mySwiper).swiper) {
            (<any>this.$refs.mySwiper)?.swiper?.update();
        }
    }

    createUpdate() {
        this.reloadFlag = false;
        self.setTimeout(() => {
            this.reloadFlag = true;
        }, 0);
    }

    // 计算横向分割线样式
    getRowLineStyle(index: number) {
        const { lineWidth, borderStyle, borderColor } = this.bgOption.lineStyle;
        const { paddingBottom, paddingTop, paddingLeft, paddingRight } = this.bgOption.paddingStyle;
        const { row, space } = this.swiper;
        const { height, width } = this.style;
        const borderWidth = parseInt(this.bgOption.borderStyle?.borderWidth || 0);
        return {
            borderBottom: `${lineWidth}px ${borderStyle} ${borderColor}`,
            color: borderColor,
            width: `${(parseInt(width) - parseInt(paddingLeft) - parseInt(paddingRight) - 2 * borderWidth) * 0.84}px`,
            // 影响因素：组件高度，上下边距，单元格间距, 边框宽度，分割线宽度
            top: `${((parseInt(height) - parseInt(paddingBottom) - parseInt(paddingTop) - 2 * borderWidth - space * (row - 1)) * index) / row + space * index - space * 0.5 - lineWidth * 0.5}px`,
        };
    }

    // 计算纵向分割线样式
    getColumnLineStyle(index: number) {
        const { lineWidth, borderStyle, borderColor } = this.bgOption.lineStyle;
        const { paddingBottom, paddingTop, paddingLeft, paddingRight } = this.bgOption.paddingStyle;
        const { column, space } = this.swiper;
        const { height, width } = this.style;
        const borderWidth = parseInt(this.bgOption.borderStyle?.borderWidth || 0);
        return {
            borderLeft: `${lineWidth}px ${borderStyle} ${borderColor}`,
            color: borderColor,
            height: `${(parseInt(height) - parseInt(paddingBottom) - parseInt(paddingTop) - 2 * borderWidth) * 0.84}px`,
            // 影响因素：组件宽度，左右边距，单元格间距
            left: `${((parseInt(width) - parseInt(paddingLeft) - parseInt(paddingRight) - 2 * borderWidth - space * (column - 1)) * index) / column + space * index - space * 0.5 - lineWidth * 0.5}px`,
        };
    }

    //获取单元格背景样式
    getItemBgStyle(index: number, option: any) {
        if (isEmpty(option)) return;
        const { backgroundStyle, diffPicOption } = option;
        const { useDiffPic, useOrderType, orderOption, picStatusKey, mapOption } = diffPicOption;
        // 使用统一图片
        if (!useDiffPic) {
            return backgroundStyle;
        }
        // 使用【按顺序】匹配方式
        if (useOrderType) {
            return {
                backgroundColor: "transparent",
                backgroundImage: `url(${getPicUrl(orderOption[index]?.picSrc)})`,
            };
        }
        return {
            backgroundColor: "transparent",
            backgroundImage: `url(${getPicUrl(this.handleStatusPic(index, picStatusKey, mapOption)?.picSrc)})`,
        };
    }

    //获取装饰->图片样式
    getItemPicStyle(index: number) {
        const { picOption } = this.decrationOption;
        const { useDiffPic, useOrderType, orderOption, picStatusKey, mapOption } = picOption;
        if (!useDiffPic) {
            return {};
        }
        if (useOrderType) {
            return {
                backgroundImage: `url(${getPicUrl(orderOption[index]?.picSrc)})`,
            };
        }
        return {
            backgroundImage: `url(${getPicUrl(this.handleStatusPic(index, picStatusKey, mapOption)?.picSrc)})`,
        };
    }

    // 获取装饰->图标样式
    getItemIconOption(index: number) {
        const { iconOption } = this.decrationOption;
        const { iconDetailList, useCustomIcon, useOrderType, orderOption, iconStatusKey, mapOption } = iconOption;
        const diffColorInfo = this.handleStatusPic(index, iconStatusKey, mapOption);
        return {
            iconClass: iconDetailList[index]?.icon || "",
            style: {
                fontSize: iconDetailList[index]?.size + "px",
                ...(useCustomIcon
                    ? {
                          ...(useOrderType
                              ? {
                                    backgroundImage: `linear-gradient(to bottom, ${orderOption[index]?.startColor} 0%, ${orderOption[index]?.startColor} 30%, ${orderOption[index]?.endColor} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${diffColorInfo?.startColor} 0%, ${diffColorInfo?.startColor} 30%, ${diffColorInfo?.endColor} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
            },
        };
    }

    // 获取标题样式
    getTextColorStyle(index: number, option: any) {
        const { useCustom, useOrderType, orderOption, statusKey, mapOption } = option;
        const customColorInfo = this.handleStatusPic(index, statusKey, mapOption);
        // 使用统一图片
        if (!useCustom) {
            return {};
        }
        // 使用【按顺序】匹配方式
        if (useOrderType) {
            return {
                "-webkit-background-clip": "text",
                "-webkit-text-fill-color": "transparent",
                backgroundImage: `linear-gradient(to bottom, ${orderOption[index]?.startColor} 0%, ${orderOption[index]?.startColor} 30%, ${orderOption[index]?.endColor} 100%)`,
            };
        }
        return {
            "-webkit-background-clip": "text",
            "-webkit-text-fill-color": "transparent",
            backgroundImage: `linear-gradient(to bottom, ${customColorInfo?.startColor}, ${customColorInfo?.startColor} 30%, ${customColorInfo?.endColor} 100%)`,
        };
    }

    // 获取数值样式
    getStyleWithTitle(index: number, option: any) {
        const { colorWithTitle } = option;
        return colorWithTitle
            ? {
                  ...this.titleOption.colorStyle,
                  ...this.getTextColorStyle(index, this.titleOption),
              }
            : {
                  ...this.getTextColorStyle(index, option),
              };
    }

    // 获取百分比，总数，单位样式
    getStyleWithValue(index: number, option: any) {
        const { colorWithValue } = option;
        return colorWithValue
            ? {
                  ...this.infoOption.valueColorStyle,
                  ...this.getStyleWithTitle(index, this.infoOption.valueOption),
              }
            : {
                  ...this.getTextColorStyle(index, option),
              };
    }

    getTendencyIconClass(tendency: string) {
        const tendencyMap: any = {
            up: this.tendencyOption.upArrowOption,
            equal: this.tendencyOption.equalOption,
            down: this.tendencyOption.downArrowOption,
        };
        return tendencyMap[tendency]?.className;
    }

    getTendencyStyle(tendency: string) {
        const tendencyMap: any = {
            up: this.tendencyOption.upArrowOption,
            equal: this.tendencyOption.equalOption,
            down: this.tendencyOption.downArrowOption,
        };
        return tendencyMap[tendency]?.style;
    }

    /**
     * 获取【匹配参数】配置图片
     * index: 当前单元格索引
     * picStatusKey: 匹配字段
     * mapOption: 匹配关系列表
     * */
    handleStatusPic(index: number, picStatusKey: string, mapOption: any) {
        const currentVal = this.cardData[index]?.[picStatusKey];
        return mapOption.find((e: any) => {
            if (e.result.indexOf(">") === 0) {
                return currentVal > e.result.split(">")[1];
            } else if (e.result.indexOf("<") === 0) {
                return currentVal < e.result.split("<")[1];
            } else if (/\[(.+?)\]/.test(e.result)) {
                const reg = new RegExp("(?<=\\[)(.+?)(?=\\])");
                let input = e.result.match(reg)[0].split(",");
                if (input[0] && input[1]) {
                    return +currentVal >= +input[0] && +currentVal <= +input[1];
                }
            } else if (/\((.+?)\)/.test(e.result)) {
                const reg = new RegExp("(?<=\\()(.+?)(?=\\))");
                let input = e.result.match(reg)[0].split(",");
                if (input[0] && input[1]) {
                    return +currentVal > +input[0] && +currentVal < +input[1];
                }
            } else if (/\[(.+?)\)/.test(e.result)) {
                const reg = new RegExp("(?<=\\[)(.+?)(?=\\))");

                let input = e.result.match(reg)[0].split(",");
                if (input[0] && input[1]) {
                    return +currentVal >= +input[0] && +currentVal < +input[1];
                }
            } else if (/\((.+?)\]/.test(e.result)) {
                const reg = new RegExp("(?<=\\()(.+?)(?=\\])");
                let input = e.result.match(reg)[0].split(",");
                if (input[0] && input[1]) {
                    return +currentVal > +input[0] && +currentVal <= +input[1];
                }
            } else {
                return e.result === String(currentVal);
            }
        });
    }

    isSelected(item: any) {
        return this.selectOption.open && this.currentSelectName === item.name;
    }

    isHoverSelected(item: any) {
        return this.selectOption.open && this.hoverOption.open && this.hoverName === item.name;
    }

    onMouseleave() {
        this.hoverName = "";
    }

    onMouseover(para: any) {
        if (this.selectOption.open && this.hoverOption.open) {
            this.hoverName = para.name;
        }
    }

    onClick(para: any) {
        if (isEmpty(para)) return;
        if (this.isActive) {
            this.currentSelectName = this.currentSelectName === para.name ? "" : para.name;
        }
        this.emitSelectEvent(para);
    }
}

BasicInfo25.getConfigs = getConfigs;
export default BasicInfo25;
