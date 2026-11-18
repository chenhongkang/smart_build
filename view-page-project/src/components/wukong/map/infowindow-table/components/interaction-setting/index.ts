import { Vue, Component, Model, Prop, Watch, Emit, Inject } from "vue-property-decorator";
import ModuleInteractionSettings from "@/views/create/component/module-interaction-settings";
import interaction from "./interaction.json";
import { isEmpty, assignIn } from "lodash-es";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleInteractionSettings }
};

@WithRender
@Component(componentOpts)
export default class InteractionSetting extends Vue {
    @Inject() readonly infowindowRoot!: any;

    @Model("change", { type: Boolean })
    drawerVisible!: boolean;
    @Prop() eventName!: string;
    @Prop() moduleInfo!: any;
    @Prop() pageType!: any;
    @Prop() pageProjectInfo!: any;
    @Prop() layers!: Array<any>;
    @Prop() modules!: Array<any>;
    @Prop() mapBase!: any;
    @Prop() groupId!: any;
    @Prop() getCurInteraction!: Function;
    @Prop() curInfoWindowId!: any;
    @Prop() infoWindowName!: string;
    @Prop({ default: () => [] })
    interactionList!: any[];

    infoData = {};

    get isInfoDataEmpty() {
        return isEmpty(this.infoData);
    }

    @Emit()
    interactionChange(interactions: any) {
        //
    }

    @Watch("drawerVisible", { immediate: true })
    onVisibleUpdate(nv: boolean) {
        if (!nv) return;
        this.infoData = assignIn({ ...interaction }, { value: [...this.interactionList] });
    }

    mounted() {
        this.infowindowRoot.$refs.infoConfig.appendChild(this.$el);
    }

    onChangeDataInteraction(interactions: any) {
        this.interactionChange(interactions);
    }

    handleClose() {
        this.$emit("change", false);
    }
}
