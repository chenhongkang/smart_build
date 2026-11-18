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
    fontStyle: FontStyle;
    strokeStyle: StrokeStyle;
    gradientStyle: GradientStyle;
    shadowStyle: ShadowStyle;
};

type CloseStyle = Omit<FontStyle, "fontFamily" | "fontWeight">;

type ImageConf = ShowConf & {
    placeholderImg: string;
    style: SizeStyle & { "object-fit": string; border?: string };
};

type ContentConf = BaseConf & {
    propertyStyle: FontStyle & { display: "inline-block" | "block"; width: string };
    valueStyle: FontStyle;
};

type ButtonConf = BaseConf & {
    buttonStyle: SizeStyle & FontStyle & { backgroundColor: string; border?: string };
};

type FootLineStyle = ShowConf & {
    "--foot-line-height": string;
};

export type InfoConf = {
    exteriorConf: ExteriorConf;
    titleConf: TitleConf;
    closeStyle: CloseStyle;
    imageConf: ImageConf;
    contentConf: ContentConf;
    buttonConf: ButtonConf;
    footerLineStyle: FootLineStyle;
};

export type InfoData = {
    id?: string;
    name: "image" | "title" | "field" | "button";
    text: string;
    value: string | null;
    type: "field" | "interaction";
    style: {};
    config?: { interaction: any };
    fn?: Function;
};
