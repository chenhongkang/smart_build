const basic = [
  ['社区数', 82, '个'],
  ['网格数', 315, '个'],
  ['网格员数', 678, '人'],
  ['在线人员数', 612, '人'],
  ['车辆数', 114, '辆'],
  ['在线车辆数', 86, '辆'],
];

const stages = [
  ['上报', 1286],
  ['立案', 1174],
  ['派遣', 1142],
  ['处置', 1088],
  ['核查', 1049],
  ['办结', 1016],
];

const indexes = [
  ['受理', 1240],
  ['立案', 1174],
  ['处置', 1088],
  ['结案', 1016],
];

const types = [
  ['占道经营', 338],
  ['非机动车乱停放', 271],
  ['暴露垃圾', 225],
  ['店外经营', 168],
  ['广告牌匾破损', 144],
  ['其他', 140],
];

const regions = [
  ['东城区', 352, 321, 300, 280],
  ['西城区', 298, 271, 251, 235],
  ['南城区', 245, 225, 208, 194],
  ['北城区', 213, 195, 180, 170],
  ['中心区', 178, 162, 149, 137],
];

const sources = [
  ['巡查上报', 438],
  ['微信上报', 246],
  ['智能上报', 232],
  ['1245热线', 180],
  ['市民投诉', 120],
  ['其他来源', 70],
];

const words = [
  ['占道经营', 152],
  ['乱停放', 128],
  ['店外经营', 102],
  ['暴露垃圾', 94],
  ['流动摊贩', 86],
  ['垃圾满溢', 63],
  ['广告牌破损', 57],
  ['人行道', 46],
  ['井盖破损', 38],
  ['道路保洁', 31],
];

const trend = [
  ['2026-11-18', 862],
  ['2026-11-19', 930],
  ['2026-11-20', 894],
  ['2026-11-21', 1058],
  ['2026-11-22', 1106],
  ['2026-11-23', 1198],
  ['2026-11-24', 1286],
];

const cases = [
  {
    id: 1,
    type: '占道经营',
    time: '15:42:08',
    date: '2026-11-24',
    source: '巡查上报',
    region: '东城区',
    address: '民安路与景和街交叉口',
    description: '人行道有摊点占用通行空间。',
  },
  {
    id: 2,
    type: '非机动车乱停放',
    time: '15:36:21',
    date: '2026-11-24',
    source: '微信上报',
    region: '中心区',
    address: '迎春巷便民服务点',
    description: '共享单车停放超出划线范围。',
  },
  {
    id: 3,
    type: '暴露垃圾',
    time: '15:18:43',
    date: '2026-11-24',
    source: '智能上报',
    region: '西城区',
    address: '文景路便民广场',
    description: '广场步道周边发现散落垃圾。',
  },
  {
    id: 4,
    type: '店外经营',
    time: '15:02:18',
    date: '2026-11-24',
    source: '1245热线',
    region: '南城区',
    address: '惠民路商铺段',
    description: '有商铺将货物摆放至店外通道。',
  },
  {
    id: 5,
    type: '广告牌匾破损',
    time: '14:53:06',
    date: '2026-11-24',
    source: '市民投诉',
    region: '北城区',
    address: '锦泰大道街口',
    description: '沿街一处广告牌匾边角破损。',
  },
];

const diagnoses = [
  ['趋势诊断', '上报数较上一日增加 7.3%（1,198 → 1,286 件）'],
  ['区域诊断', '东城区上报最多，共 352 件，占 27.4%'],
  ['类型诊断', '占道经营排名第一，共 338 件，占 26.3%'],
];

function filterCases(field, value) {
  if (field === 'all' || (field === 'stage' && value === '上报')) return cases.slice();
  if (field === 'stage') return [];

  const fields = {
    region: ['region'],
    source: ['source'],
    type: ['type'],
    date: ['date'],
    word: ['type', 'source', 'region', 'address', 'description'],
  };
  const keys = fields[field];
  if (!keys || value == null) return [];

  const query = String(value).toLocaleLowerCase();
  return cases.filter((item) => keys.some((key) => String(item[key]).toLocaleLowerCase().includes(query)));
}

module.exports = { basic, stages, indexes, regions, sources, types, words, trend, cases, diagnoses, filterCases };
