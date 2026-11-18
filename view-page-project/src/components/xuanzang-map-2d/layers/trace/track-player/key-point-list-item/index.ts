import { computed, inject } from 'vue';
import type { PropType } from 'vue';
import { Vue, Component, Prop } from "vue-property-decorator";
import type { KeyPoint } from '../../utils/interface';
import "./index.scss";

const KEY_POINT_TYPE = {
    1: '上班打卡',
    2: '下班打卡',
    3: '停留',
    4: '离线',
    5: '恢复在线',
};

// 关键点样式
const KEY_POINT_IMG = {
    1: require('../assets/resource/on-work.png'),
    2: require('../assets/resource/off-work.png'),
    3: require('../assets/resource/stay.png'),
    4: require('../assets/resource/off-line.png'),
    5: require('../assets/resource/on-line.png'),
};

const KEY_POINT_STYLE = {
    1: '90deg, #06a17f1a 0%, #06a17f0d 100%',
    2: '90deg, #3388ff1a 1%, #3388ff0d 99%, #f5f7fa21 99%',
    3: '90deg, #3388ff1a 1%, #3388ff0d 99%, #f5f7fa21 99%',
    4: '90deg, #1b4e9a0d 0%, #f5f7fa21 99%',
    5: '90deg, #06a17f1a 0%, #06a17f0d 100%',
};

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

type PopupFunction = (index: number) => void;

@WithRender
@Component(componentOpts)
export class KeyPointListItem extends Vue {
    @Prop({ type: Object as PropType<KeyPoint>, required: true })
    public data!: KeyPoint;

    public pointData = computed(() => {
        const keyPointType = this.data.type;
        return {
            label: KEY_POINT_TYPE[keyPointType as keyof typeof KEY_POINT_TYPE],
            time: this.data.time,
            index: this.data.index,
            backgroundColor: KEY_POINT_STYLE[keyPointType as keyof typeof KEY_POINT_STYLE],
            img: KEY_POINT_IMG[keyPointType as keyof typeof KEY_POINT_IMG],
        };
    });

    // privateshowPopup = inject('showPopup') as PopupFunction;

    public show(index: number){
        // showPopup(index);
    };
}