import html2canvas from "html2canvas";
import { dataURItoBlob } from "@/common/utils/function";

export async function getCapture(params: { el: HTMLDivElement; options?: any; format?: "image/jpeg" | "image/png" }) {
    let { el, options } = params;
    options = { useCORS: true, backgroundColor: null, allowTaint: true, scale: window.devicePixelRatio, ...options };
    let canvas = await html2canvas(el, {
        // onclone: (documentClone: any) => {
        //     const screenResize = documentClone.querySelector("#screen-resize-hzl");
        //     if (screenResize) screenResize.innerHTML = "";
        //     const screenMain: any = documentClone.querySelector("#screen-main");
        //     if (screenMain && screenMain.style.transform) {
        //         const transform = screenMain.style.transform.replace(/scale\(([\d\+\-\.]+)\)/gi, "scale(1)");
        //         screenMain.style.transform = transform;
        //     }
        // },
        ...options
    });
    let context = canvas.getContext("2d");
    if (context) context.imageSmoothingEnabled = false;
    return canvas.toDataURL(params.format || "image/jpeg");
}

export async function getCaptureFile(params: { el: HTMLDivElement; options?: any; format?: "image/jpeg" | "image/png" }) {
    let dataUrl = await getCapture(params);
    let formData = new FormData();
    let blob = dataURItoBlob(dataUrl);
    formData.append("file", blob, Date.now() + (params.format === "image/png" ? ".png" : ".jpg"));
    return formData;
}
