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
    @Prop() ownerId!: string;
    @Prop() sourceMap!: any;
    @Prop() ownerToken!: string;
    btnText: string = this.btnStyle.btnText;
    styleObject = {
        color: this.btnStyle.fillColor + "!important",
        fontSize: this.btnStyle.fontSize + "px !important",
        fontWeight: this.btnStyle.fontWeight + "!important"
    };

    public showRadar() {
        this.$bus.$emit("menuClick", this.ownerId, this.sourceMap, this.ownerToken);
    }
}
export default SearchAroundMenu;
