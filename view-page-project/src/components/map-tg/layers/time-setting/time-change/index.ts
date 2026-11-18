import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep } from "lodash-es";
import Moment from "moment";
import dayjs from "dayjs";
import "./index.scss";

const map2dTrackInfo: any = {};

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class TimeChange extends Vue {
    @Prop() offsetX!: number;
    @Prop() offsetY!: number;
    @Prop() backGroundColor!: string;
    @Prop() duration!: number;
    @Prop({})
    public emap!: any;

    public currentTime: string = "";
    public silderEnable: boolean = false;
    public tooltipVisible: boolean = false;
    public silderValue: number = 0;
    public date: any = Moment().startOf("day");
    timeInterval: any;
    second: number = 0;
    minute: number = 0;
    hour: number = 0;
    displayCurrent: boolean = true;
    lightParam: string = "";
    public marks: Record<number, any> = {
        0: { label: "0:00", style: { color: "rgba(229,232,237,0.8)", fontSize: "20px" } },
        6: { label: "6:00", style: { color: "rgba(229,232,237,0.8)", fontSize: "20px" } },
        12: { label: "12:00", style: { color: "rgba(229,232,237,0.8)", fontSize: "20px" } },
        18: { label: "18:00", style: { color: "rgba(229,232,237,0.8)", fontSize: "20px" } },
        24: { label: "24:00", style: { color: "rgba(229,232,237,0.8)", fontSize: "20px" } }
    };

    public getCurrentTime() {
        const currentTime = new Date();
        this.hour = currentTime.getHours();
        this.minute = currentTime.getMinutes();
        const seconds = currentTime.getSeconds();
        this.lightParam = `${this.hour.toString().padStart(2, "0")}:${this.minute.toString().padStart(2, "0")}`;
        this.currentTime = `${this.hour.toString().padStart(2, "0")}:${this.minute.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
    }

    public getCurrentSecond() {
        const currentTime = new Date();
        const seconds = currentTime.getSeconds();
        return `${seconds.toString().padStart(2, "0")}`;
    }

    public mounted() {
        this.getCurrentTime();
        this.silderValue = (this.hour * 60 + this.minute) / 60;
        this.setInterval();
    }

    convertTime(time: number) {
        return `${time.toString().padStart(2, "0")}`;
    }

    public setInterval() {
        this.timeInterval = setInterval(() => {
            if (!this.displayCurrent) {
                if (this.second === 60) {
                    this.minute = this.minute + 1;
                    if (this.minute === 60) {
                        this.hour = this.hour + 1;
                        this.minute = 0;
                        if (this.hour > 23) this.hour = this.hour - 24;
                    }
                    this.second = 0;
                }
                let secondString = this.convertTime(this.second);
                let minuteString = this.convertTime(this.minute);
                let hourString = this.convertTime(this.hour);
                this.currentTime = hourString + ":" + minuteString + ":" + secondString;
                this.lightParam = hourString + ":" + minuteString;
                this.second += 1;
            } else {
                this.getCurrentTime();
            }
            this.silderValue = (this.hour * 60 + this.minute) / 60;
        }, 1000);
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

    public currentTimeSwitch(checked: any) {
        if (checked) {
            this.silderEnable = true;
            this.displayCurrent = true;
        } else {
            this.silderEnable = false;
            this.displayCurrent = false;
        }
    }

    public afterTimeSliderChange(value: any) {
        this.tooltipVisible = false;
    }

    public timeSliderChange(value: any) {
        this.tooltipVisible = true;
        this.currentTime = this.timeTips(value) + ":" + this.getCurrentSecond();
        let hourMinuteSecond = this.currentTime.split(":");
        this.second = Number(hourMinuteSecond[2]);
        this.minute = Number(hourMinuteSecond[1]);
        this.hour = Number(hourMinuteSecond[0]);
        this.displayCurrent = false;
    }

    @Watch("lightParam", { deep: true })
    changeLightByTime() {
        let jsonData = {
            envTime: this.lightParam,
            alwayForward: false,
            duration: this.duration
        };
        this.emap.uniCall("setEnvTime", jsonData, (result: any) => {
            console.log(result);
        });
    }

    public beforeDestroy() {
        this.$timer.clearInterval(this, this.timeInterval);
    }
}
