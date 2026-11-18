import { Vue } from "vue-property-decorator";
import qs from "qs";

class Service extends Vue {
    public getFlyAreaItems<T>(url: string, params?: { [key: string]: any }) {
        let fullUrl = `${url}`;
        if (params) {
            fullUrl = `${url}?${qs.stringify(params)}`;
        }
        return this.service.get<T>(fullUrl);
    }

    public getFlyAreaData<T>(url: string, options?: { status?: string; assort?: string }) {
        // 不允许同时传status和assort
        const { status, assort } = options || {};
        if (status && assort) {
            throw new Error("status和assort不能同时传");
        }
        let fullUrl = `${url}`;
        if (status) {
            fullUrl = `${url}?${qs.stringify({ status })}`;
        } else if (assort) {
            fullUrl = `${url}?${qs.stringify({ assort })}`;
        }
        return this.service.get<T>(fullUrl);
    }

    // 获取数据
    public getDeviceItems<T>(url: string, type: "AIRSPACE" | "FACILITY" | "ROUTE") {
        const fullUrl = `${url}?${qs.stringify({ type })}`;
        return this.service.get<T>(fullUrl);
    }

    // 获取机场和无人机信息
    public getAirportAndDroneInfo<T>(url: string) {
        return this.service.post<T>(url);
    }
}
export default new Service();
