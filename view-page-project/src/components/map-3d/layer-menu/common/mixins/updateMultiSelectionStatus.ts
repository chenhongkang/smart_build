import { Vue, Component, Watch, Prop } from "vue-property-decorator";
import { uniq, assignIn } from "lodash-es";
@Component
export default class UpdateMultiSelectionStatus extends Vue {
    @Prop() status!: boolean;

    svgStyle = {
        width: 0,
        height: 0
    };

    @Watch("status")
    onCheckedListUpdate(nv: boolean) {
        if (!nv) return;
        this.initBgCanvas();
        const map3d = document.getElementById("map-3d");
        if (!map3d) return;
        let cssTextArr = map3d.style.cssText.split(";").filter(Boolean);
        cssTextArr = uniq(cssTextArr.concat("pointer-events: none"));
        map3d.style.cssText = cssTextArr.join(";");
    }

    initBgCanvas() {
        const width = this.$parent?.$el?.clientWidth || 0;
        const height = this.$parent?.$el?.clientHeight || 0;
        this.svgStyle = assignIn({}, { width, height });
    }
}
