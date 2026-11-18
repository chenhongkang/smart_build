import WithRender from "./index.html";
import { Vue, Component, Prop } from "vue-property-decorator";
import Fragment from "./frag";
import { getHoverEffectBinding } from "@/common/utils/hover-effect";
import "./index.scss";

interface InfoScreen {
    [index: string]: any;
    x: number;
    y: number;
    width: number;
    height: number;
    parentId: string | null;
}

interface InfoData extends InfoScreen {
    children: Array<InfoScreen>;
}

@WithRender
@Component({
    name: "ViewGroup",
    components: {
        Fragment
    }
})
export default class ViewGroup extends Vue {
    @Prop() info!: InfoData;
    @Prop() parentInfo!: InfoData;
    @Prop() getPara!: Function;

    _viewGroupName = "ViewGroup";

    get isLayer() {
        return this.info?.beGroup;
    }

    get groupTransformStyle() {
        const rotateX = Number(this.info?.style?.rotateX ?? 0);
        const rotateY = Number(this.info?.style?.rotateY ?? 0);
        const rotateZ = Number(this.info?.style?.rotateZ ?? 0);
        return {
            width: "100%",
            height: "100%",
            transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
            transformStyle: "preserve-3d",
            boxSizing: "border-box"
        };
    }

    get groupHoverBinding() {
        return getHoverEffectBinding(this.info?.style?.hover);
    }
}
