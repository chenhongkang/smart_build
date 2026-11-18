export const config = [
    {
        name: "plineStyleLabel",
        displayName: "边框类型:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "plineStyle",
                displayName: "边框类型配置",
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
        name: "plineWidthLabel",
        displayName: "边框宽度:",
        className: "rowTwo",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "plineWidth",
                displayName: "边框宽度配置",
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
        name: "plineSidePointLabel",
        displayName: "边框端点:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "plineSidePoint",
                displayName: "边框端点配置",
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
        name: "plineTurnPointLabel",
        displayName: "边框拐点:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "plineTurnPoint",
                displayName: "边框拐点配置",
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
        name: "plineColorLabel",
        displayName: "边框颜色:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "plineColor",
                displayName: "边框颜色配置",
                value: "rgba(0, 255, 255, 0.6)",
                type: "w-color-picker",
                className: "w40",
                props: {
                    isShowInput: true,
                    colorFormat: "rgba"
                }
            }
        ]
    },
    {
        name: "pfillStyleLabel",
        displayName: "填充类型:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "pfillStyle",
                displayName: "填充类型配置",
                value: "icon-tianchong",
                isShowName: false,
                isShowTitle: true,
                config: {
                    align: "horizon",
                    size: "w32"
                },
                options: [
                    {
                        name: "wutianchong",
                        displayName: "无填充",
                        value: "icon-wutianchong"
                    },
                    {
                        name: "tianchong",
                        displayName: "填充",
                        value: "icon-tianchong"
                    },
                    {
                        name: "wangge",
                        displayName: "网格",
                        value: "icon-wangge"
                    },
                    {
                        name: "xiewangge",
                        displayName: "斜网格",
                        value: "icon-xiewangge"
                    },
                    {
                        name: "zuoxiexian",
                        displayName: "左斜线",
                        value: "icon-zuoxiexian"
                    },
                    {
                        name: "youxiexian",
                        displayName: "右斜线",
                        value: "icon-youxiexian"
                    },
                    {
                        name: "shuxian",
                        displayName: "竖线",
                        value: "icon-shuxian"
                    },
                    {
                        name: "hengxian",
                        displayName: "横线",
                        value: "icon-hengxian"
                    }
                ],
                type: "w-icon-btns",
                className: "w40"
            }
        ]
    },
    {
        name: "pfillColorLabel",
        displayName: "填充颜色:",
        warp: "w-item",
        config: {
            align: "horizon"
        },
        value: [
            {
                name: "pfillColor",
                displayName: "填充颜色配置",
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
