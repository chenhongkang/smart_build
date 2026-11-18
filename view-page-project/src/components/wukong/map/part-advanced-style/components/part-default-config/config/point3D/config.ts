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
                name: "iconSize",
                displayName: "请输入",
                value: 1.0,
                type: "w-input-number",
                config: {
                    suffix: "倍"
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
