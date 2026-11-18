export const config = [
    {
        name: "iconSize",
        displayName: "图标尺寸:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "iconSizeW",
                displayName: "请输入",
                value: 32,
                type: "w-input-number",
                config: {
                    suffix: "W"
                }
            },
            {
                name: "iconSizeH",
                displayName: "请输入",
                value: 41,
                type: "w-input-number",
                config: {
                    suffix: "H"
                }
            }
        ]
    },
    {
        name: "altitude",
        displayName: "离地高度:",
        className: "rowTwo",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "altitude",
                displayName: "(二维不需配置)",
                value: 0,
                type: "w-input-number",
                className: "w32",
                config: {
                    suffix: "H"
                }
            }
        ]
    }
];
