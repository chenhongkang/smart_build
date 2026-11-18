import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import ChartOption from "./chart-option";
import Moment from "moment";
import dayjs from "dayjs";
import "./index.scss";

const infoDefault: any = {};

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export class TrackPlayer extends Vue {
    @Prop({ default: "" })
    public id!: string;

    @Prop({ default: () => infoDefault })
    public info!: any;

    @Prop({})
    public emap!: any;

    @Prop({})
    public close!: Function;

    @Prop({})
    public chartData!: Array<{ text?: string; value?: number }>;

    @Prop({ default: false })
    public spinning: boolean | undefined;

    @Prop({ default: false })
    public nodata: boolean | undefined;

    public chartOption: any = ChartOption;

    @Emit()
    dateChange() {
        return this.date;
    }

    public defaultDate: any = Moment().startOf("day");
    public date: any = Moment().startOf("day");
    public curSpeed: number = 1;
    public speedList: Array<any> = [
        {
            value: 1,
            label: "1.0 X"
        },
        {
            value: 10,
            label: "10.0 X"
        },
        {
            value: 50,
            label: "50.0 X"
        },
        {
            value: 100,
            label: "100.0 X"
        },
        {
            value: 480,
            label: "480.0 X"
        }
    ];
    public isRunning: boolean = false;
    public viewState: boolean = false;

    public time24: Array<any> = [];
    public timeScale: Array<any> = [];

    public timeInterval: Array<any> = [0, 24];

    public disabledDate(date: any) {
        return date && date.format("YYYY-MM-DD 24:00:00") > `${dayjs().format("YYYY-MM-DD")} 24:00:00`;
    }

    public get isToday() {
        return dayjs(this.date).format("YYYY-MM-DD") === dayjs().format("YYYY-MM-DD");
    }

    public get location() {
        return {
            left: `${this.info?.x || 0}px`,
            top: `${this.info?.y || 0}px`
        };
    }

    public onDateChange(date: any, dateString: string) {
        this.date = date;
        this.timeInterval = [0, 24];
        this.dateChange();
    }

    @Watch("curSpeed", { immediate: true })
    public onSpeedChange(nv: number) {
        this.emap.playObjectTrace(40 / nv, true);
    }

    @Watch("chartData", { immediate: true, deep: true })
    public onChartDataChange(nv: any) {
        if (!nv || nv.length == 0) return;
        this.time24Format();
        this.initChart([]);
        this.initChart(nv);
    }

    public mounted() {
        for (let i = 0; i < 97; i++) {
            if (i % 4 === 0) {
                this.timeScale.push(-10);
            } else {
                this.timeScale.push(-5);
            }
        }
    }

    public time24Format() {
        this.time24 = [];
        const fotmatString = "YYYY-MM-DD HH:00:00";
        for (let i = 0; i < 24; i++) {
            this.time24.push({
                name: dayjs(this.date.hour(i).format(fotmatString)).valueOf(),
                value: [dayjs(this.date.hour(i).format(fotmatString)).valueOf(), ""]
            });
        }
        this.time24.push({
            name: dayjs(this.date.hour(23).format(fotmatString)).valueOf() + 3600000,
            value: [dayjs(this.date.hour(23).format(fotmatString)).valueOf() + 3600000, ""]
        });
    }

    public initChart(data: Array<{ text?: string; value?: number; name?: string }>) {
        ChartOption.xAxis[0].data = this.time24.map(g => g.name);
        ChartOption.series[0].data = this.time24;
        ChartOption.series[2].data = this.timeScale;
        ChartOption.series[1].data = data.map(g => {
            return {
                name: dayjs(g.name).valueOf(),
                value: [dayjs(g.name).valueOf(), g.value]
            };
        });
        this.chartOption = ChartOption;
    }

    public timeTips(value: any) {
        return this.hourMinuteFormat(value);
    }

    public hourMinuteFormat(value: any, isShowSecond: boolean = false, isNextDay: boolean = false) {
        let hour: number = value;
        let minute: number = 0;
        if (value.toString().includes(".")) {
            hour = parseInt(value);
            minute = (value - hour) * 60;
        }
        if (isShowSecond) {
            return dayjs(this.date)
                .hour(hour)
                .minute(minute)
                .format("HH:mm:00");
        }
        if (isNextDay && isShowSecond) {
            return dayjs(this.date)
                .endOf("day")
                .format("HH:mm:00");
        }
        return dayjs(this.date)
            .hour(hour)
            .minute(minute)
            .format("HH:mm");
    }

    public onTrackRepaint() {
        this.$emit("trackrepaint", this.timeInterval);
    }

    @Emit()
    onFast(status: number) {
        return status;
    }

    public onPlay(status: boolean) {
        //播放\暂停
        this.isRunning = status;
        this.emap.playObjectTrace();
    }

    public onPrevDay() {
        this.date = dayjs(this.date).subtract(1, "day");
        this.timeInterval = [0, 24];
        this.$emit("datechange", this.date);
    }

    public onNextDay() {
        if (this.isToday) return;
        this.date = dayjs(this.date).add(1, "day");
        this.timeInterval = [0, 24];
        this.$emit("datechange", this.date);
    }
}
