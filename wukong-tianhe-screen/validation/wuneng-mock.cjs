const http = require('http')

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
}

const env = (result, extra = {}) => ({ hasError: false, result, message: null, tag: null, totalCount: 1, ...extra })

http.createServer((req, res) => {
  Object.entries(cors).forEach(([key, value]) => res.setHeader(key, value))
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }
  let raw = ''
  req.on('data', (chunk) => { raw += chunk })
  req.on('end', () => {
    const body = raw ? JSON.parse(raw) : {}
    const url = req.url || ''
    let out = env(null)

    if (url.includes('/api/cgdb/region/list')) {
      out = env([{ id: '440106', regionCode: '440106', regionName: '天河区' }])
    } else if (url.includes('/api/cgdb/patrol/simple/list')) {
      out = env([], { totalCount: 88 })
    } else if (url.includes('/api/cgdb/vehicle-type/list')) {
      out = env([
        { id: '1', vehicleTypeName: '环卫车辆' },
        { id: '2', vehicleTypeName: '厨余车辆' }
      ])
    } else if (url.includes('/api/cgdb/vehicle/count')) {
      out = env(body.vehicleTypeId === '1' ? 80 : body.vehicleTypeId === '2' ? 40 : 120)
    } else if (url.includes('/api/cgdb/recordsSource/list')) {
      out = env([{ id: '9', eventSrcName: '视频识别上报' }])
    } else if (url.includes('@state=recordsSource')) {
      out = env([
        { name: '1', text: '信息采集员上报', report: 42 },
        { name: '5', text: '自行处置上报', report: 31 },
        { name: '9', text: '视频识别上报', report: 18 },
        { name: '3', text: '市民投诉', report: 12 },
        { name: '7', text: '上级派遣', report: 8 }
      ])
    } else if (url.includes('@state=eventType')) {
      out = env([
        { name: '351', text: '街面秩序', report: 38 },
        { name: '353', text: '其他事件', report: 27 },
        { name: '352', text: '市容环境', report: 21 },
        { name: '354', text: '公共设施', report: 14 },
        { name: '355', text: '园林绿化', report: 6 }
      ])
    } else if (url.includes('@state=disposeUnit')) {
      out = env([
        { name: '1', text: '环卫一所', report: 33 },
        { name: '2', text: '执法一队', report: 26 },
        { name: '3', text: '市政维护中心', report: 19 },
        { name: '4', text: '园林绿化中心', report: 11 }
      ])
    } else if (url.includes('/api/cgdbstat/records/count')) {
      const value = body.reportNum ? 12 : body.archiveNum ? 94 : body.overtimeToDisposeNum ? 2 : body.eventSrcId ? 18 : 106
      out = env(value)
    } else {
      out = { ...env(null), hasError: true, message: `mock 未处理：${url}` }
    }

    console.log(`${req.method} ${url} -> ${JSON.stringify(out.result)}${out.totalCount !== 1 ? ` total=${out.totalCount}` : ''}`)
    res.writeHead(200)
    res.end(JSON.stringify(out))
  })
}).listen(5199, '127.0.0.1', () => console.log('mock wuneng listening on http://127.0.0.1:5199'))
