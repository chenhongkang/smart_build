import { Vue, Component, Prop } from "vue-property-decorator";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class SearchAroundMenu extends Vue {
    @Prop() btnStyle!: { [key: string]: string };
    btnText: string = this.btnStyle.btnText;

    public showRadar() {
        this.$bus.$emit("aMapMenuClick");
    }
}
export default SearchAroundMenu;
