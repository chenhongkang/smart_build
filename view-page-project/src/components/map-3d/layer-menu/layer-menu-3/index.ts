import { Component, Mixins } from "vue-property-decorator";
import LayerMenuBase from "@/components/map-3d/layer-menu/components/layer-menu-base";
import MultipleSelectionBg from "./components/multiple-selection-bg";
import Legend from "./components/legend";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { Legend, LayerMenuBase, MultipleSelectionBg }
};

@WithRender
@Component(componentOpts)
class LayerMenu3 extends Mixins(LayerMenuBase) {
    legendInitData: any = {
        燃气企业: [
            {
                img: require(`./assets/company-blue.png`),
                name: "管道气"
            },
            {
                img: require(`./assets/company-orange.png`),
                name: "瓶装气"
            },
            {
                img: require(`./assets/company-green.png`),
                name: "车用气"
            }
        ],
        燃气场站: [
            {
                img: require(`./assets/station-1.png`),
                name: "天然气场站"
            },
            {
                img: require(`./assets/station-2.png`),
                name: "液化石油气储配站"
            },
            {
                img: require(`./assets/station-3.png`),
                name: "瓶装气供应站"
            },
            {
                img: require(`./assets/station-4.png`),
                name: "燃气汽车加气站"
            }
        ],
        燃气非居用户: [],
        燃气管网: [
            {
                img: require(`./assets/line-red.png`),
                name: "高压管线"
            },
            {
                img: require(`./assets/line-blue.png`),
                name: "中压管线"
            }
        ]
    };
    legendData: Array<any> = [];
    legendSource: Array<any> = [];

    onRelationMenuIdChange(relationMenuIdList: string[]) {
        // 取监听数组的最后一位来表示点击最新的相关图层
        if (relationMenuIdList.length > 0) {
            const lastId = relationMenuIdList[relationMenuIdList.length - 1];
            const target = this.legendSource.filter(item => item.ids.includes(lastId));
            this.legendData = target;
        } else {
            this.legendData = [];
        }
    }

    mounted() {
        // 处理图例数据
        if (this.menuData && this.menuData.length > 0) {
            this.legendSource = [];
            this.menuData.forEach(item => {
                let ids = [item.id];
                if (item.layers && item.layers.length > 0) {
                    item.layers.forEach((itm: any) => {
                        ids.push(itm.id);
                    });
                }
                this.legendSource.push({
                    ids: ids,
                    name: item.name,
                    data: this.legendInitData[item.name]
                });
            });
        }
    }
    static staticInteraction: Object;
}
LayerMenu3.staticInteraction = {};
export default LayerMenu3;
