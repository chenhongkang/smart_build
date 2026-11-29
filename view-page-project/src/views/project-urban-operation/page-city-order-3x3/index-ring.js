// 沿用 Page 4 环图配色；颜色绑定环节名称，而不是数量排名。
const colors = { 受理: '#ff4b23', 立案: '#129bd1', 处置: '#b88e08', 结案: '#00a5a2' };
function indexRing(rows) {
  const sum = rows.reduce((n, [, count]) => n + count, 0);
  const items = rows.map(([name, value]) => ({
    name,
    value,
    share: (sum ? (100 * value) / sum : 0).toFixed(1),
    itemStyle: { color: colors[name] }
  }));
  return {
    items,
    option: {
      tooltip: {
        trigger: 'item',
        renderMode: 'richText',
        confine: true,
        formatter: ({ data }) => `${data.name}：${data.value} 件\n占四项环节计数：${data.share}%`
      },
      series: [
        {
          type: 'pie',
          radius: [57, 69],
          stillShowZeroSum: false,
          showEmptyCircle: true,
          emptyCircleStyle: { color: '#244965' },
          label: { show: false },
          labelLine: { show: false },
          data: sum ? items : []
        }
      ]
    }
  };
}
module.exports = { indexRing };
