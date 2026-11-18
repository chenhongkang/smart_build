import { Vue } from "vue-property-decorator";
import { QueryTask } from "../utils/interface";
interface QueryTrace {
    startTime: string;
    endTime: string;
    deviceSn: string;
}

interface QueryTimes {
    deviceCode: string; // '37028301';
    videoDate: string; //'2024-02-29';
}

interface QueryUrl {
    deviceCode: string; // '37028301';
    videoDate: string; //'2024-02-29';
    period: number[]; // [57426, 57639];
}

interface QueryMediaList {
    jobId: string;
    page: number;
    pageSize: number;
}

interface QueryDockUav {
    domain?: number;
    deviceSn?: string;
    nickname?: string;
}

class Service extends Vue {
    getConfig() {
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        return { headers: { Authorization: token }, withCredentials: false };
    }

    getUrl(url: string) {
        const pre = (window as any).globalPara.xkServer;
        return `${pre}${url}`;
    }

    // 根据jobId获取多媒体列表
    public getMediaList<T>(params: QueryMediaList) {
        const url = this.getUrl(`/unity/gis/media/getmedialist`);
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 根据机场或者遥控器sn查询无人机sn
    public getUavSnByParantSn<T>(sn: string) {
        const url = this.getUrl(`/unity/gis/manage/getchildsnbydevicesn?deviceSn=${sn}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 根据机场或者遥控器sn查询无人机sn
    public getDockUavList<T>(params: QueryDockUav) {
        const url = this.getUrl(`/unity/gis/manage/getdevicebaseinfolist`);
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 根据设备序列号获取视频流
    public getVideoStream<T>(sn: string) {
        const url = this.getUrl(`/unity/gis/manage/getlivepullurl?deviceSn=${sn}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 获取航线配置
    public getRouteSettingById<T>(id: string) {
        const url = this.getUrl(`/unity/gis/wayline/config/getdetail?waylineId=${id}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 获取航线展示信息-id
    public getRouteShowById<T>(id: string) {
        const url = this.getUrl(`/unity/gis/wayline/file/getgeojson?waylineId=${id}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 查询航线的航点-根据航线id
    public getWayLineById<T>(id: string) {
        const url = this.getUrl(`/unity/gis/wayline/file/getpoints?waylineId=${id}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 查询飞机轨迹
    public getTrace<T>(params: QueryTrace) {
        const url = this.getUrl(`/unity/gis/traceosd/gettracelistbytime?deviceSn=${params.deviceSn}&startTime=${params.startTime}&endTime=${params.endTime}`);
        return this.service.get<T>(url, this.getConfig());
    }

    public getTraceByJobId<T>(id: string) {
        const url = this.getUrl(`/unity/gis/traceosd/gettracelistbyjobid?jobId=${id}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 获取设备某天可回放时间段
    public getPlayTimes<T>(params: QueryTimes) {
        const url = this.getUrl(`/unity/gis/media/getmediaperiod`);
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 获取某时段播放链接
    public getPlayurl<T>(params: QueryUrl) {
        const url = this.getUrl(`/unity/gis/media/getmediaurl`);
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 获取架次列表
    public getTaskList<T>(params: QueryTask) {
        const url = this.getUrl("/unity/gis/wayline/gettasklist");
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 开启机舱直播
    public openLive<T>(id: string) {
        const params = {
            urlType: 1,
            videoId: id,
            videoQuality: 0,
            videoType: "wide"
        };
        const url = this.getUrl("/unity/gis/manage/updatelivestart");
        return this.service.post<T>(url, params, this.getConfig());
    }

    // 关闭机舱直播
    public closeLive<T>(id: string) {
        const params = {
            videoId: id
        };
        const url = this.getUrl("/unity/gis/manage/updatelivestop");
        return this.service.post<T>(url, params, this.getConfig());
    }
}
export default new Service();
