import { Vue } from "vue-property-decorator";

class Service extends Vue {
    getConfig() {
        const token = "Bearer " + (window as any).globalPara.xkAccessToken;
        return { headers: { Authorization: token }, withCredentials: false };
    }

    getUrl(url: string) {
        const pre = (window as any).globalPara.xkServer;
        return `${pre}${url}`;
    }
    // 查询aoi  1三维2影像3全景
    public getAoiList<T>(layerType: number[]) {
        const p = {
            poiName: "",
            layerType,
            page: 1,
            pageSize: 1000
        };
        const url = this.getUrl("/unity/gis/map/getpoilistwithlayer");
        return this.service.post<T>(url, p, this.getConfig());
    }

    // 下载成果
    public createAOIDownloadTask<T>(id: string) {
        const url = this.getUrl(`/unity/gis/map/getlayerurl?id=${id}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 获取网格成果-新
    public getGridStat<T>(level?: number) {
        const url = this.getUrl(`/unity/gis/media/getfilegridstat?level=${level || 37}`);
        return this.service.get<T>(url, this.getConfig());
    }

    // 获取空域数据
    // 大疆
    public getDjiArea<T>() {
        const url = this.getUrl("/unity/gis/map/flightarea/dj/getall");
        return this.service.post<T>(url, {}, this.getConfig());
    }
    // 自定义禁飞区
    public getCustomArea<T>() {
        const p = {
            condition: {
                deleteStatus: 0
            },
            paging: {
                pageIndex: 1,
                pageSize: 1000
            }
        };
        const url = this.getUrl("/unity/gis/map/flightarea/getlist");
        return this.service.post<T>(url, p, this.getConfig());
    }
}
export default new Service();
