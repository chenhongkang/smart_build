const maskDom = document.getElementById("preLoadMask");

export function showMask() {
    if (maskDom) {
        maskDom.style.display = "block";
    }
}

export function hideMask() {
    if (maskDom) {
        maskDom.style.display = "none";
    }
}
