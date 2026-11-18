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

export type ExteriorConf = {
    enable: boolean;
    style: SizeStyle & { color: string; backgroundColor: string };
};

type TitleConf = {
    fontStyle: FontStyle;
};

type ContentConf = {
    propertyStyle: Omit<FontStyle, "fontFamily" | "fontWeight">;
    valueStyle: Omit<FontStyle, "fontFamily" | "fontWeight"> & { rowCount: number; rowLimit: boolean };
};
export interface PartMapDataType {
    dataTypeID: null | number;
    displayOrder: number;
    fieldCaption: string;
    fieldName: string;
    fieldTypeInfo: "string" | "double" | "time";
    value: null;
}

export type InfoConf = {
    exteriorConf: ExteriorConf;
    titleConf: TitleConf;
    contentConf: ContentConf;
};

export type InfoData = {
    name: "image" | "title" | "field" | "button";
    text: string;
    value: string | null;
    type: "field" | "interaction";
    style: {};
    config?: { interaction: any };
    fn?: Function;
};
