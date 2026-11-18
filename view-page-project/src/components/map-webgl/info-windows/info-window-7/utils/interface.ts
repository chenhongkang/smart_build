type CommonConf = {
    enable: boolean;
    show: boolean;
    count: number;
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
    font: any;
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

type TitleConf = ShowConf & {
    fontStyle: FontStyle;
    strokeStyle: StrokeStyle;
    gradientStyle: GradientStyle;
    shadowStyle: ShadowStyle;
    bgStyle: Pick<SizeStyle, "width">;
};

export type ExteriorConf = EnableConf & {
    style: SizeStyle & { flexFlow: "row" | "row-reserve" } & { color: string; backgroundColor: string };
};

type CloseConf = Omit<FontStyle, "fontFamily" | "fontWeight">;

type ContentConf = BaseConf & {
    propertyStyle: FontStyle & { display: "inline-block" | "block" };
    valueStyle: FontStyle;
};

type ButtonConf = BaseConf & {
    buttonStyle: SizeStyle & FontStyle & { backgroundColor: string; border?: string };
};

export interface InfoConf {
    titleConf: TitleConf;
    exteriorConf: ExteriorConf; // 外观配置
    borderConf: any;
    closeConf: CloseConf; // 关闭样式
    contentConf: ContentConf; // 内容配置
    buttonConf: ButtonConf; // 按钮配置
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
