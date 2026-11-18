function getToolsStyle(config: any): any {
    let style: any = {};
    ["search", "menu", "tool"].forEach(item => {
        let singleItem = config?.[item] || {};
        style[item] = {
            top: singleItem?.y + "px",
            left: singleItem?.x + "px",
            width: (singleItem?.width || singleItem?.w) + "px",
            height: (singleItem?.height || singleItem?.h) + "px",
            zIndex: singleItem?.level,
            style: singleItem?.style
        };
    });
    return style;
}

export { getToolsStyle };
