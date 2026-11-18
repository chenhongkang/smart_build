import { Vue, Component } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class Check extends Vue {
    authCode = "";
    async onCheck() {
        this.$emit("onChecked", this.authCode);
    }
}
