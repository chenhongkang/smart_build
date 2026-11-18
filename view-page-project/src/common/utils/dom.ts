export const on = function(
    element: HTMLElement | Document | Window,
    event: string,
    handler: any, // EventListenerOrEventListenerObject
    useCapture = false
): void {
    if (element && event && handler) {
        element.addEventListener(event, handler, useCapture);
    }
};

export const off = function(
    element: HTMLElement | Document | Window,
    event: string,
    handler: any // EventListenerOrEventListenerObject
): void {
    if (element && event && handler) {
        element.removeEventListener(event, handler, false);
    }
};

export const once = function(element: HTMLElement | Document | Window, event: string, handler: any): void {
    const func = (ev: Event) => {
        handler(ev);
        off(element, event, func);
    };
    on(element, event, func);
};
