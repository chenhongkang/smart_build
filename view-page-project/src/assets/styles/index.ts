// 插件样式
import "normalize.css";
import "animate.css";
import "swiper/css/swiper.css";
// 样式
import "./index.scss";
// iconfont
// import "@/assets/styles/fonts/iconfont/iconfont.css";

// 项目iconfont
export function addIconFont(iconfonts: Array<any>) {
    for (const el of iconfonts) {
        const curEl: any = document.querySelector(`link[${el.attr}]`);
        if (curEl) {
            if (curEl.getAttribute(el.href) !== el.url) curEl.setAttribute("href", el.url);
        } else {
            let link = document.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css");
            link.setAttribute("href", el.url);
            document.head.appendChild(link);
        }
    }
}

export function loadIconFont() {
    if (!(<any>window).isIconFontLoad && (<any>window).webSetting) {
        let iconfonts = [
            {
                url: (<any>window).webSetting.serviceUrl + "/files/iconfont/base/iconfont.css?=" + new Date().getTime(),
                attr: "icon-base"
            },
            {
                url: (<any>window).webSetting.serviceUrl + "/files/iconfont/senior/iconfont.css?=" + new Date().getTime(),
                attr: "icon-senior"
            }
        ];
        addIconFont(iconfonts);
        (<any>window).isIconFontLoad = true;
    }
}

loadIconFont();
