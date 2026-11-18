import { debounce, throttle } from "lodash-es";

export function Debounce(wait = 200, options = { leading: true, trailing: false }): MethodDecorator {
    return (_target, methodIdentifier, descriptor: TypedPropertyDescriptor<any>) => {
        const originalMethodImpl = descriptor.value;
        descriptor.value = debounce(originalMethodImpl, wait, options);
    };
}

export function Throttle(wait = 200, options = { leading: false, trailing: true }): MethodDecorator {
    return (_target, methodIdentifier, descriptor: TypedPropertyDescriptor<any>) => {
        const originalMethodImpl = descriptor.value;
        descriptor.value = throttle(originalMethodImpl, wait, options);
    };
}

export function Confirm(title: string, content: string) {
    return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
        if (!target.$confirm || typeof target.$confirm !== "function") {
            console.log("Confirm修饰器无法触发");
        }
        const originFunc = descriptor.value;
        descriptor.value = function(item: unknown) {
            return new Promise((resovle, reject) => {
                const that = this;
                target.$confirm({
                    title,
                    content,
                    onOk() {
                        resovle(originFunc.call(that, item));
                    },
                    onCancel() {
                        console.log("Cancel");
                        resovle("Cancel");
                    }
                });
            });
        };
    };
}
