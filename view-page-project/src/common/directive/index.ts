import concat from "./concat";
import clickOutside from "./clickoutside";
import focusOutside from "./focusoutside";
import swiper from "./swiper";
import showTextTootip from "./showtootip";
import showEchartText from "./showEchartText";
// import highlight from "./highlight";

export default (Vue: any) => {
    Vue.directive("concat", concat);
    Vue.directive("clickOutside", clickOutside);
    Vue.directive("focusOutside", focusOutside);
    Vue.directive("swiper", swiper);
    Vue.directive("showTootip", showTextTootip);
    Vue.directive("showEchartText", showEchartText);
    // Vue.directive("highlight", highlight);
};
