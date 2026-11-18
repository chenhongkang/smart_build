import { Vue, Component, Prop } from "vue-property-decorator";
import { keys, forEach } from "lodash-es";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class HeatMapLegenedUnity extends Vue {
    @Prop() offsetX!: number;
    @Prop() offsetY!: number;
    @Prop() gradient!: any;

    get percentage() {
        return keys(this.gradient).sort((a, b) => parseFloat(a) - parseFloat(b));
    }

    get style() {
        let gradientColor = ``;
        forEach(this.percentage, (key: any) => {
            if (gradientColor) gradientColor += ", ";
            gradientColor += `${this.gradient[key].replace(", 1", "")} ${parseFloat(key) * 100}%`;
        });
        return {
            background: `linear-gradient(to right, ${gradientColor})`
        };
    }

    get color() {
        return this.gradient[this.percentage[0]].replace(", 1", "");
    }

    get colorMid() {
        return this.gradient[this.percentage[Math.round(this.percentage.length / 2) - 1]].replace(", 1", "");
    }

    get colorEnd() {
        return this.gradient[this.percentage[this.percentage.length - 1]].replace(", 1", "");
    }
}
