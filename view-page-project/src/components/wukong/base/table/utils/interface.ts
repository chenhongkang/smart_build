export interface Columns {
    key: string;
    title: string;
    width?: number;
    slot?: string;
    selectOptions?: unknown[];
    inputIndex?: number[];
    slotIndex?: number[];
    callback?: Function | string;
    fn?: Function | string;
    readonly?: boolean;
    style?: any;
}
