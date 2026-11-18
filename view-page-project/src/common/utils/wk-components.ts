// Find components downward
export function findComponentsDownward(context: Vue, componentName: string): Array<Vue> {
    return context.$children.reduce((components: Array<Vue>, child) => {
        if (child.$options.name === componentName) components.push(child);
        const foundChilds = findComponentsDownward(child, componentName);
        return components.concat(foundChilds);
    }, []);
}

export function findComponentUpward(context: Vue, componentName: string | string[], componentNames?: string[]) {
    if (typeof componentName === "string") {
        componentNames = [componentName];
    } else {
        componentNames = componentName;
    }

    let parent = context.$parent;
    let name = parent?.$options?.name;
    while (parent && (!name || componentNames.indexOf(name) < 0)) {
        parent = parent.$parent;
        if (parent) name = parent.$options.name;
    }
    return parent;
}
