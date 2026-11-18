import { Vue, Component } from "vue-property-decorator";
import { flattenNavigation, safeNavigationUrl, systemNavigationState } from "@/common/utils/system-navigation";
import "./index.scss";

const WithRender = require("./index.html");

@WithRender
@Component
export default class SystemIframe extends Vue {
    get navigation() {
        return flattenNavigation().find(node => node.id === this.$route.params.id && node.type === "IFRAME");
    }

    get source() {
        return this.navigation && safeNavigationUrl(this.navigation.url);
    }

    get message() {
        return systemNavigationState.error || "导航已禁用、已删除或您没有访问权限，请刷新后重试";
    }
}
