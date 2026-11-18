export const fields = [
    {
        key: "elevation",
        field: "相对高",
        fieldLabel: "相对高",
        unit: "米",
        value: "-",
        accuracy: 1
    },
    {
        key: "homeDistance",
        field: "离起点距离",
        fieldLabel: "离起点距离",
        unit: "米",
        value: "-",
        accuracy: 1
    },
    {
        key: "horizontalSpeed",
        field: "水平速度",
        fieldLabel: "水平速度",
        unit: "米/秒",
        value: "-",
        accuracy: 1
    },
    {
        key: "height",
        field: "绝对高",
        fieldLabel: "绝对高",
        unit: "米",
        value: "-",
        accuracy: 1
    },
    {
        key: "batteryPercent",
        field: "剩余电量",
        fieldLabel: "剩余电量",
        unit: "%",
        value: "-",
        accuracy: 1
    },
    {
        key: "verticalSpeed",
        field: "垂直速度",
        fieldLabel: "垂直速度",
        unit: "米/秒",
        value: "-",
        accuracy: 1
    },
    {
        key: "mileage",
        field: "飞行里程",
        fieldLabel: "飞行里程",
        unit: "米",
        value: "-",
        accuracy: 1
    },
    {
        key: "takeUpTime",
        field: "飞行时长",
        fieldLabel: "飞行时长",
        unit: "分钟",
        value: "-",
        accuracy: 1
    },
    {
        key: "windSpeed",
        field: "风速",
        fieldLabel: "风速",
        unit: "米/秒",
        value: "-",
        accuracy: 1
    }
];

export const uavStatus: Record<number, { label: string; className: string; fontClass: string }> = {
    0: { label: "待机", className: "xk-on-line", fontClass: "xk-font-line" },
    1: { label: "起飞准备", className: "xk-on-success", fontClass: "xk-font-success" },
    2: { label: "起飞准备完毕", className: "xk-on-success", fontClass: "xk-font-success" },
    3: { label: "手动飞行", className: "xk-on-work", fontClass: "xk-font-work" },
    4: { label: "自动起飞", className: "xk-on-work", fontClass: "xk-font-work" },
    5: { label: "航线飞行", className: "xk-on-work", fontClass: "xk-font-work" },
    6: { label: "全景拍照", className: "xk-on-work", fontClass: "xk-font-work" },
    7: { label: "智能跟随", className: "xk-on-work", fontClass: "xk-font-work" },
    8: { label: "ADS-B躲避", className: "xk-on-work", fontClass: "xk-font-work" },
    9: { label: "自动返航", className: "xk-on-work", fontClass: "xk-font-work" },
    10: { label: "自动降落", className: "xk-on-work", fontClass: "xk-font-work" },
    11: { label: "强制降落", className: "xk-on-work", fontClass: "xk-font-work" },
    12: { label: "三桨叶降落", className: "xk-on-work", fontClass: "xk-font-work" },
    13: { label: "升级中", className: "xk-on-line", fontClass: "xk-font-line" },
    14: { label: "未连接", className: "xk-on-offline", fontClass: "xk-font-offline" },
    15: { label: "APAS", className: "xk-on-line", fontClass: "xk-font-line" },
    16: { label: "虚拟摇杆状态", className: "xk-on-line", fontClass: "xk-font-line" },
    17: { label: "指令飞行", className: "xk-on-work", fontClass: "xk-font-work" }
};

export const unknownStatus = { label: "未知状态", className: "xk-on-offline", fontClass: "xk-font-offline" };
