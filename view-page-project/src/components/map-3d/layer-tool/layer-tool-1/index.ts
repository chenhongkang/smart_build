import { Component } from "vue-property-decorator";
import LayerToolBase from "../components/layer-tool-base";
@Component({ extends: LayerToolBase })
export default class LayerTool1 extends LayerToolBase {
    iconStyle = { color: "#fff" };
    bgFillColor = "rgba(0,58,96,0.8)";
}
