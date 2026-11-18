import type { PropType } from 'vue';
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import type { KeyPoint } from '../../utils/interface';
import { KeyPointListItem } from '../key-point-list-item';
import { cloneDeep } from 'lodash-es';
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
    components: { KeyPointListItem }
};

@WithRender
@Component(componentOpts)
export class KeyPointList extends Vue {
    @Prop({ type: Array as PropType<KeyPoint[]>, required: true })
    public data!: KeyPoint[];
    @Prop({ type: Object, required: true })
    public keyStyle!: { [key: string]: string };

    public closeImg = require('../assets/resource/plus.png');

    public getKeyPointListData = (data: KeyPoint[]): KeyPoint[] => {
        return data.map((point) => {
            return {
                type: point.type,
                index: point.index,
                time: this.praseTime(point.time.split(' ')[1]),
            };
        });
    };

    public praseTime = (time: string): string => {
        const arr = time.split(':');
        return `${arr[0]}:${arr[1]}`;
    };

    public get style () { 
        const curStyle: { [key: string]: string } = this.keyStyle || {};
        const temp = cloneDeep(curStyle);
        // Reflect.deleteProperty(temp, 'height');
        const tempStyle = { ...temp, ...{ 'max-height': curStyle.height } };
        return tempStyle;
    };

    public get keyPointData() {
        return this.getKeyPointListData(this.data);

    }

}
