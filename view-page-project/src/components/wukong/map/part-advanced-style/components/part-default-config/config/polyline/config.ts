export const config = [
    {
        name: "lineStyleLabel",
        displayName: "线条类型:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "lineStyle",
                displayName: "线条类型配置",
                value: "solid",
                type: "w-select",
                className: "w40",
                options: [
                    {
                        name: "——————————————",
                        value: "solid"
                    },
                    {
                        name: "————\u00a0\u00a0\u00a0\u00a0————\u00a0\u00a0\u00a0\u00a0————",
                        value: "dash"
                    },
                    {
                        name: "——\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0——\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0——",
                        value: "dash-dot"
                    },
                    {
                        name:
                            ".\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.",
                        value: "dot"
                    },
                    {
                        name: "——————\u00a0\u00a0\u00a0\u00a0——————",
                        value: "long-dash"
                    },
                    {
                        name: "——————\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0——————\u00a0\u00a0\u00a0\u00a0.",
                        value: "long-dash-dot"
                    },
                    {
                        name: "——————\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0——————\u00a0\u00a0\u00a0\u00a0.\u00a0\u00a0\u00a0\u00a0.",
                        value: "long-dash-dot-dot"
                    },
                    {
                        name: "——\u00a0\u00a0——\u00a0\u00a0——\u00a0\u00a0——\u00a0\u00a0——\u00a0\u00a0——\u00a0\u00a0——",
                        value: "short-dash"
                    },
                    {
                        name: "——\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.",
                        value: "short-dash-dot"
                    },
                    {
                        name: "——\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0——\u00a0\u00a0.\u00a0\u00a0.",
                        value: "short-dash-dot-dot"
                    },
                    {
                        name:
                            ".\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.\u00a0\u00a0.",
                        value: "short-dot"
                    }
                ]
            }
        ]
    },
    {
        name: "lineWidthLabel",
        displayName: "线条宽度:",
        className: "rowTwo",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "lineWidth",
                displayName: "线条宽度配置",
                value: 4,
                type: "w-input-number",
                className: "w40",
                config: {
                    min: 1,
                    max: 100
                }
            }
        ]
    },
    {
        name: "lineSidePointLabel",
        displayName: "线段端点:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "lineSidePoint",
                displayName: "线段端点配置",
                value: "round",
                type: "w-select",
                className: "w40",
                options: [
                    {
                        name: "圆角",
                        value: "round"
                    },
                    {
                        name: "直角",
                        value: "butt"
                    }
                ]
            }
        ]
    },
    {
        name: "lineTurnPointLabel",
        displayName: "线段拐点:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "lineTurnPoint",
                displayName: "线段拐点配置",
                value: "bevel",
                type: "w-select",
                className: "w40",
                options: [
                    {
                        name: "圆角",
                        value: "round"
                    },
                    {
                        name: "直角",
                        value: "miter"
                    },
                    {
                        name: "切角",
                        value: "bevel"
                    }
                ]
            }
        ]
    },
    {
        name: "lineColorLabel",
        displayName: "线段颜色:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "lineColor",
                displayName: "线段颜色配置",
                value: "rgba(0, 255, 255, 0.6)",
                type: "w-color-picker",
                className: "w40",
                props: {
                    isShowInput: true,
                    colorFormat: "rgba"
                }
            }
        ]
    }
];
