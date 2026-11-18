import { Vue, Component, Prop } from "vue-property-decorator";
import { MenuData, PassiveTriggerData } from "@/components/map-3d/layer-menu/common/utils/interface";

@Component
export default class LayerMenuProps extends Vue {
    @Prop({ type: Array, default: () => [] }) menus!: MenuData[];
    @Prop({ default: false }) mapLoad!: boolean;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: "mouseover" }) subMenuTriggerMode!: string;
    @Prop() passiveTriggerData!: PassiveTriggerData;
}
