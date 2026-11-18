import { DirectiveOptions } from "vue";
import { getPicUrl, getObjSrc } from "@/common/utils/function";

const SAFE_DATA_IMAGE_REG = /^data:image\/(png|jpeg|jpg|gif|bmp|webp);base64,[a-z0-9+/=\s]+$/i;
const UNSAFE_PROTOCOL_REG = /^(javascript|vbscript|file):/i;

function hasControlChar(value: string) {
    return value.split("").some(item => {
        const code = item.charCodeAt(0);
        return code < 32 || code === 127;
    });
}

function isSafeImageUrl(url = "") {
    const value = String(url).trim();
    const lowerValue = value.toLocaleLowerCase();
    if (!value) return true;
    if (hasControlChar(value)) return false;
    if (SAFE_DATA_IMAGE_REG.test(value)) return true;
    if (lowerValue.indexOf("data:") === 0) return false;
    if (UNSAFE_PROTOCOL_REG.test(value)) return false;
    try {
        const protocol = new URL(value, window.location.origin).protocol;
        return ["http:", "https:"].includes(protocol);
    } catch (e) {
        return false;
    }
}

function getConcatUrl(value: any) {
    if (typeof value === "string") {
        if (!isSafeImageUrl(value)) return "";
        return getPicUrl(value);
    }
    if (!isSafeImageUrl(value?.value)) return "";
    return getObjSrc(value);
}

function setConcatUrl(el: any, url = "") {
    if (el.tagName === "IMG") {
        el.src = isSafeImageUrl(url) ? url : "";
    } else {
        el.style.backgroundImage = isSafeImageUrl(url) ? `url(${JSON.stringify(url)})` : "none";
    }
}

const concat: DirectiveOptions = {
    bind: (el: any, binding, vNode) => {
        setConcatUrl(el, getConcatUrl(binding.value));
    },
    update: (el: any, binding, vnode) => {
        if (typeof binding.value === "string") {
            if (binding.oldValue !== binding.value) {
                setConcatUrl(el, getConcatUrl(binding.value));
            }
        } else {
            if (binding.oldValue?.value !== binding.value?.value) {
                setConcatUrl(el, getConcatUrl(binding.value));
            }
        }
    }
};

export default concat;
