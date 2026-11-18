import Moment from "moment";
let option: any = {
    color: ["#fff"],
    textStyle: {
        color: "#8DBCDB"
    },
    tooltip: {
        show: false
    },
    grid: {
        left: "60px",
        right: "60px",
        top: "5%",
        bottom: "4%",
        containLabel: true
    },
    xAxis: [
        {
            type: "time",
            data: [],
            splitNumber: 12,
            axisLine: {
                show: true,
                lineStyle: {
                    color: "#00C3FF"
                }
            },
            splitLine: {
                show: false
            },
            axisTick: {
                show: false,
                alignWithLabel: true
            },
            axisLabel: {
                color: "#fff",
                fontSize: 12,
                formatter: function(value: number, index: number) {
                    let data = new Date(value);
                    let hours = data.getHours();
                    if (hours % 2 !== 0) return "";
                    if (hours === 0 && index === 25) return "24:00";
                    return Moment()
                        .hour(hours)
                        .format("HH:00");
                }
            }
        },
        {
            show: false,
            data: [],
            boundaryGap: false
        }
    ],
    yAxis: [
        {
            type: "value",
            axisLine: {
                show: false
            },
            splitLine: {
                show: false
            },
            axisTick: {
                show: false
            },
            axisLabel: {
                show: false
            }
        },
        {
            show: false
        }
    ],
    series: [
        {
            name: "",
            type: "line",
            data: []
        },
        {
            name: "轨迹聚合数",
            type: "line",
            smooth: true,
            symbol: "none",
            lineStyle: {
                color: "#0091FA"
            },
            areaStyle: {
                color: {
                    type: "linear",
                    x: 0,
                    y: 0,
                    x2: 0,
                    y2: 1,
                    colorStops: [
                        {
                            offset: 0,
                            color: "#0091FA"
                        },
                        {
                            offset: 1,
                            color: "#00C3FF"
                        }
                    ],
                    global: false
                }
            },
            data: []
        },
        {
            name: "刻度",
            type: "bar",
            xAxisIndex: 1,
            yAxisIndex: 0,
            label: {
                normal: {
                    show: false
                }
            },
            data: [],
            barGap: "50%",
            barWidth: 2,
            itemStyle: {
                normal: {
                    color: "#00C3FF",
                    barBorderRadius: 10
                }
            },
            markPoint: {
                symbol: "rect",
                symbolSize: [6, 50],
                itemStyle: {
                    color: "#ffff00",
                    opacity: 0.8
                },
                data: [
                    {
                        name: "时间游标",
                        yAxis: 0,
                        x: "0%"
                    }
                ]
            },
            z: 0
        }
    ]
};

export default option;
