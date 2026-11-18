export const configDeep = {
    themeColors: [
        {
            name: "highLightColorLabel",
            displayName: "高亮颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "高亮颜色配置",
                    value: "rgba(62, 161, 198, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "titleContainerColorLabel",
            displayName: "标题栏颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "标题栏颜色配置",
                    value: "rgba(35, 125, 178, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "backgroundColorLabel",
            displayName: "背景渐变色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "startColor",
                    displayName: "背景渐变色配置1",
                    value: "rgba(30, 59, 105, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                },
                {
                    name: "endColor",
                    displayName: "背景渐变色配置2",
                    value: "rgba(13, 35, 56, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        }
    ],
    fonts: [
        {
            name: "titleFontLabel",
            displayName: "标题栏字体:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "标题栏字体颜色配置",
                    value: "rgba(255, 255, 255, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                },
                {
                    name: "size",
                    displayName: "标题栏字体大小",
                    value: 18,
                    type: "w-input-number"
                }
            ]
        },
        {
            name: "areaFontLabel",
            displayName: "区域栏字体:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "区域栏字体颜色配置",
                    value: "rgba(255, 255, 255, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                },
                {
                    name: "size",
                    displayName: "区域栏字体大小",
                    value: 14,
                    type: "w-input-number"
                }
            ]
        },
        {
            name: "bigEventFontLabel",
            displayName: "大类字体:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "大类字体变色配置",
                    value: "rgba(255, 255, 255, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                },
                {
                    name: "size",
                    displayName: "大类字体大小",
                    value: 16,
                    type: "w-input-number"
                }
            ]
        },
        {
            name: "smallEventFontLabel",
            displayName: "小类字体:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "小类字体变色配置",
                    value: "rgba(255, 255, 255, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                },
                {
                    name: "size",
                    displayName: "小类字体大小",
                    value: 14,
                    type: "w-input-number"
                }
            ]
        }
    ],
    closeBtn: [
        {
            name: "isShow",
            displayName: "是否显示:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "show",
                    displayName: "是否显示",
                    value: "true",
                    type: "w-custom-radio",
                    options: [
                        {
                            name: "show",
                            text: "显示",
                            value: "true",
                            imgUrl: ""
                        },
                        {
                            name: "unShow",
                            text: "不显示",
                            value: "false",
                            imgUrl: ""
                        }
                    ]
                }
            ]
        },
        {
            name: "closeBtnColorLabel",
            displayName: "按钮颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "按钮颜色配置",
                    value: "rgba(255, 255, 255, 1)",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        }
    ],
    searchBar: [
        {
            name: "background",
            displayName: "背景颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "背景颜色",
                    value: "#00275199",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "defaultTextColor",
            displayName: "默认文字颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "默认文字颜色",
                    value: "#FFFFFF",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "highlightColor",
            displayName: "搜索图标颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "搜索图标颜色",
                    value: "#33E2FF",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "resultBackground",
            displayName: "搜索结果背景:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "搜索结果背景",
                    value: "#002751",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "selectBg",
            displayName: "结果高亮背景:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "结果高亮背景:",
                    value: "#33e2ff66",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "selectColor",
            displayName: "结果高亮颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "结果高亮颜色",
                    value: "#33E2FF",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        }
    ],
    layerSelectionBar: [
        {
            name: "activeLabel",
            displayName: "是否显示:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "active",
                    displayName: "是否显示",
                    value: "true",
                    type: "w-custom-radio",
                    options: [
                        {
                            name: "show",
                            text: "显示",
                            value: "true",
                            imgUrl: ""
                        },
                        {
                            name: "unShow",
                            text: "不显示",
                            value: "false",
                            imgUrl: ""
                        }
                    ]
                }
            ]
        },
        {
            name: "background",
            displayName: "背景颜色",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "背景颜色",
                    value: "#00275199",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "defaultTextColor",
            displayName: "默认文本颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "默认文本颜色",
                    value: "#FFFFFF",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "selectedColor",
            displayName: "选中背景色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "选中背景色",
                    value: "#33E2FF66",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        },
        {
            name: "highlightColor",
            displayName: "选中文字颜色:",
            warp: "w-item",
            config: {
                align: "horizon"
            },
            value: [
                {
                    name: "color",
                    displayName: "选中文字颜色",
                    value: "#33E2FF",
                    type: "w-color-picker",
                    className: "w40",
                    props: {
                        isShowInput: true
                    }
                }
            ]
        }
    ]
};
