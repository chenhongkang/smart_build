import { Component } from "vue-property-decorator";
import LayerToolBase from "../components/layer-tool-base";

@Component({ extends: LayerToolBase })
export default class LayerTool2 extends LayerToolBase {
    iconStyle = { color: "#2786E7" };
    bgFillColor = "rgba(255,255,255,0.9)";
}
