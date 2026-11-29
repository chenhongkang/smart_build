function buildPressureSummary(rows) {
  const lengths = rows.map(row => {
    const value = Number(row.value);
    return { ...row, value: Number.isFinite(value) && value > 0 ? value : 0 };
  });
  const total = lengths.reduce((sum, item) => sum + item.value, 0);
  const items = lengths.map(item => ({ ...item, percent: (total ? item.value / total * 100 : 0).toFixed(1) }));
  return {
    total: total.toFixed(2),
    items,
    option: {
      tooltip: {
        trigger: 'item', renderMode: 'richText', confine: true,
        formatter: ({ data }) => `${data.name}\n${data.value} km · ${data.percent}%`
      },
      series: [{
        type: 'pie', radius: [59, 70], label: { show: false }, labelLine: { show: false },
        stillShowZeroSum: false, showEmptyCircle: true, emptyCircleStyle: { color: '#244965' },
        data: total ? items.map(i => ({ name: i.label, value: i.value, percent: i.percent, itemStyle: { color: i.color } })) : []
      }]
    }
  };
}

module.exports = { buildPressureSummary };
