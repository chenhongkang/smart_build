import { isEmpty } from "lodash-es";
import { DirectiveOptions } from "vue";

const swiper: DirectiveOptions = {
    inserted: (el: any, binding: any) => {
        dealSwiper(el, binding);
    },
    componentUpdated: (el: any, binding: any) => {
        dealSwiper(el, binding);
    }
};

function dealSwiper(el: any, binding: any) {
    if (!el.swiper && isEmpty(el.swiper)) {
        console.error("v-swiper只能放在swiper轮播标签上!");
        return;
    }
    if (el.swiper.autoplay.running) {
        el.onmousemove = () => el.swiper.autoplay.stop();
        el.onmouseout = () => el.swiper.autoplay.start();
    }
    let canPreview = el.swiper.params.slidesPerView * el.swiper.params.slidesPerColumn;
    if (canPreview >= binding.value && binding.value !== 0 && el.className.indexOf("swiper-no-swiping") === -1) {
        el.className = el.className + " swiper-no-swiping";
    }
}

export default swiper;
