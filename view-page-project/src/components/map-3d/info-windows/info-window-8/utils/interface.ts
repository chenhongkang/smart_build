type CommonConf = {
    enable: boolean;
    show: boolean;
    count: number;
    filterEmpty: boolean;
};

type ShowConf = Pick<CommonConf, "show">;
type EnableConf = Pick<CommonConf, "enable">;
type BaseConf = Omit<CommonConf, "enable">;

type SizeStyle = {
    width: string;
    height: string;
};

type FontStyle = {
    color: string;
    fontSize: string;
    fontFamily: string;
    fontWeight: string;
};

type StrokeStyle = {
    "--strokeWidth"?: string;
    "--strokeColor"?: string;
};

type GradientStyle = {
    "background-image"?: string;
    "-webkit-background-clip"?: string;
    "-webkit-text-fill-color"?: string;
};

type ShadowStyle = {
    "text-shadow"?: string;
};

export type ExteriorConf = EnableConf & {
    style: SizeStyle & { flexFlow: "row" | "row-reserve" } & { color: string; backgroundColor: string };
};

type TitleConf = ShowConf & {
    marginStyle: any;
    fontStyle: FontStyle;
    strokeStyle: StrokeStyle;
    gradientStyle: GradientStyle;
    shadowStyle: ShadowStyle;
    bgStyle: any;
};

type CloseStyle = Omit<FontStyle, "fontFamily" | "fontWeight">;

type ImageConf = ShowConf & {
    placeholderImg: string;
    style: SizeStyle & { "object-fit": string; border?: string };
};

type ContentConf = BaseConf & {
    propertyStyle: FontStyle & { display: "inline-block" | "block" };
    valueStyle: FontStyle;
    fieldContainerStyle: { marginBottom: string };
    contentContainerStyle: any;
    contentMode: Array<{ rowNum: number }>;
};

type ButtonConf = BaseConf & {
    buttonGroupStyle: { marginTop: string };
    buttonStyle: SizeStyle & FontStyle & { backgroundColor: string; border?: string };
    iconList: Array<{ icon: string; style: { color: string } }>;
};

type FootLineStyle = ShowConf & {
    "--foot-line-height": string;
};

type BgImageStyle = {
    backgroundImage: string;
    backgroundSize: string;
};

type ArrowStyle = {
    backgroundImage: string;
    backgroundSize: string;
    width: string;
    height: string;
    top: string;
    left: string;
};

export interface InfoConf {
    exteriorConf: ExteriorConf; // 外观配置
    titleConf: TitleConf; // 标题配置
    closeStyle: CloseStyle; // 关闭样式
    imageConf: ImageConf; // 图片配置
    contentConf: ContentConf; // 内容配置
    buttonConf: ButtonConf; // 按钮配置
    footerLineStyle: FootLineStyle; // 底部线条样式
    bgImageStyle: BgImageStyle; // 背景样式
    arrowStyle: ArrowStyle; // 箭头样式
}

export interface InfoData {
    id?: string;
    name: "image" | "title" | "field" | "button";
    text: string;
    value: string | null;
    type: "field" | "interaction";
    style: {};
    config?: { interaction: any };
    fn?: Function;
}
