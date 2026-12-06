# 请求模板（原有17项及补充接口）：不执行HTTP

版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）；原文17个接口章节及过滤前言，2026-09-28读取，文档修订号未知。下面只定义函数，不调用任何端点。请求参数来源逐项见 [覆盖矩阵](README.md)、[过滤查询](filters-query.md)、[场景图层](scene-layer.md)、[区划统计](region-stat.md)、[管网](network-analysis.md)、[地图POI](map-poi.md)。

补充 getintersectlength 的证据基线与原有 17 项不同，来源与限制见 [范围内线要素与长度](intersect-length.md)。

## 使用边界

- BASE_URL、TOKEN及所有大写业务变量由调用方提供；不要把实际部署地址、令牌或业务数据写回资料。
- BASE_URL须包含实际context path；不得再额外拼一次默认/xuanzang-api。
- ID、坐标、页码、WKID采用对应数字变量；regionCode、UID、字段名、字段值采用字符串变量；OUT_FIELDS与LAYER_IDS采用数组；网络分析内部转换字段数组为逗号字符串。
- 输入几何GEOMETRY_OBJECT是已确认格式/坐标系的对象；不提供则省略。whereStr/filter用过滤组序列化字符串，geometryObj保持对象，geometry/geom才序列化。
- 代码中的true/false、0/1/2、HTTP方法、头名和路径是协议常量，不是业务样例值。
- helper分别处理query、JSON和form。返回HTTP状态、Content-Type及完整payload，不假定统一result/data层级；业务成功判定需调用方按部署契约完成。
- 不包含free自动重试。不要批量调用全部函数，尤其不要把管网返回视为实际处置指令。

## 独立JavaScript代码块

```javascript
function createXuanzangExamples({ BASE_URL, TOKEN, EXTRA_HEADERS = {} }) {
  const base = BASE_URL.replace(/\/+$/, '');
  const headers = new Headers(EXTRA_HEADERS);
  headers.set('X-Authorization', `bearer ${TOKEN}`);

  function encodeParams(values) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    }
    return params;
  }

  async function request(path, { method, query, json, form }) {
    const url = new URL(base + path);
    if (query !== undefined) {
      for (const [key, value] of encodeParams(query)) {
        url.searchParams.set(key, value);
      }
    }
    const requestHeaders = new Headers(headers);
    requestHeaders.delete('Content-Type');
    const options = { method, headers: requestHeaders, redirect: 'error' };
    if (json !== undefined) {
      requestHeaders.set('Content-Type', 'application/json');
      options.body = JSON.stringify(json);
    } else if (form !== undefined) {
      requestHeaders.set('Content-Type', 'application/x-www-form-urlencoded');
      options.body = encodeParams(form).toString();
    }
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();
    let payload = text;
    if (contentType.toLowerCase().includes('json') && text !== '') {
      payload = JSON.parse(text);
    }
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }
    return { status: response.status, contentType, payload };
  }

  const get = (path, query) => request(path, { method: 'GET', query });
  const postJson = (path, json) => request(path, { method: 'POST', json });
  const postForm = (path, form) => request(path, { method: 'POST', form });

  function filterGroups(p) {
    return [{
      leftJoinType: 0,
      filter: [{
        fieldName: p.FIELD_NAME,
        fieldValue: p.FIELD_VALUE,
        filterType: 0,
        leftJoinType: 0
      }]
    }];
  }

  // 不执行函数；选择所需的一项，在取得授权并填写变量后由调用方调用。
  return {
    // 1：POST对象；geometryObj不序列化成字符串。
    execquerytask: (p) => postJson('/unity/gis/event/execquerytask', {
      phyLayerId: p.PHY_LAYER_ID,
      sceneUid: p.SCENE_UID,
      outFields: p.OUT_FIELDS,
      whereStr: JSON.stringify(filterGroups(p)),
      geometryObj: p.GEOMETRY_OBJECT,
      wkid: p.WKID,
      outGeometryEnable: true,
      outGeoJsonEnable: true,
      pageEnable: true,
      currentPage: p.CURRENT_PAGE,
      pageSize: p.PAGE_SIZE
    }),

    // 2：即便只有一个图层，顶层也必须是数组。
    getclusters: (p) => postJson('/unity/api/gis/geodata/v1/getclusters', [{
      layerId: p.PHY_LAYER_ID,
      type: p.AGGREGATE_TYPE,
      column: p.COLUMN_NAME,
      groupBy: p.GROUP_BY,
      filter: JSON.stringify(filterGroups(p)),
      functionName: p.SPATIAL_FUNCTION,
      geometry: p.GEOMETRY_OBJECT === undefined
        ? undefined : JSON.stringify(p.GEOMETRY_OBJECT),
      wkid: p.WKID
    }]),

    // 3：RequestParam，用form，不用JSON。
    getLayerTreeByScene: (p) => postForm('/unity/api/gis/theme/v1/get-layer-tree-by-scene', {
      sceneUid: p.SCENE_UID
    }),

    // 4：节点编号不是XY或线gid；此处采用DTO默认的无向意图。
    getconnected: (p) => postJson('/unity/gis/networkanalysis/getconnected', {
      layerId: p.PHY_LAYER_ID,
      startNum: p.START_NODE_ID,
      endNum: p.END_NODE_ID,
      outFields: p.OUT_FIELDS.join(','),
      direction: false
    }),

    // 5：DIR必须依据已核验的函数版本选择；2不是双向。
    getpipesnetworkburst: (p) => postJson('/unity/gis/networkanalysis/getpipesnetworkburst', {
      layerId: p.PHY_LAYER_ID,
      dir: p.DIR,
      selectPoint: p.START_NODE_ID,
      outFields: p.OUT_FIELDS.join(',')
    }),

    // 6：源码不限制method，此处选原文POST，以form绑定。
    getwmsimageurl: (p) => postForm('/unity/gis/map/getwmsimageurl', {
      layerIds: p.LAYER_IDS.join(','),
      bbox: p.BBOX_VALUES.join(','),
      width: p.WIDTH,
      height: p.HEIGHT,
      styles: p.STYLES,
      transparent: true
    }),

    // 7：源码GET。
    getpackagesysconfigbysceneuid: (p) => get('/unity/gis/resource-manager/getpackagesysconfigbysceneuid', {
      sceneUid: p.SCENE_UID
    }),

    // 8：两种UID至少一个非空；同时存在时PACK_UID优先。
    getalllayerusagelist: (p) => get('/unity/gis/resource-manager/getalllayerusagelist', {
      packUid: p.PACK_UID,
      sceneUid: p.SCENE_UID,
      keyword: p.KEYWORD,
      groupId: p.GROUP_ID
    }),

    // 9：返回业务键CellName，即使多值也仍是字符串。
    getkeyfieldbyxy: (p) => get('/unity/gis/map/getkeyfieldbyxy', {
      sceneUid: p.SCENE_UID,
      indexname: p.INDEX_PREFIX,
      coordX: p.X,
      coordY: p.Y,
      returnMultiValue: false
    }),

    // 10：unity是POST JSON；不将此请求机械切换到free。
    querywithregionbyxy: (p) => postJson('/unity/gis/resource-manager/poi/querywithregionbyxy', {
      sceneUid: p.SCENE_UID,
      coordX: p.X,
      coordY: p.Y,
      wkid: p.WKID,
      inputCoordConvert: false,
      withPosition: true
    }),

    // 11：查询根时REGION_CODE与PARENT_REGION_TYPE均不提供。
    getsubregionbycode: (p) => get('/unity/gis/region/getsubregionbycode', {
      sceneUid: p.SCENE_UID,
      regionCode: p.REGION_CODE,
      regionType: p.PARENT_REGION_TYPE
    }),

    // 12：此模板采用sceneUid，不混入整数sceneId。
    querypartregionstat: (p) => postJson('/unity/gis/stat/querypartregionstat', {
      sceneUid: p.SCENE_UID,
      regionCode: p.REGION_CODE,
      themeId: p.THEME_ID
    }),

    // 13：源码GET。
    getthemelistbyscene: (p) => get('/unity/gis/resource-manager/getthemelistbyscene', {
      sceneUid: p.SCENE_UID
    }),

    // 14：true时按服务名称分组，不是按专题。
    queryvectorlayersbyscene: (p) => get('/unity/gis/resource-manager/queryvectorlayersbyscene', {
      sceneUid: p.SCENE_UID,
      returnWithGroup: false
    }),

    // 15：LAYER_IDS长度1至10；没有whereStr与分页字段。
    queryfeatures: (p) => postJson('/unity/gis/datasource/queryfeatures', {
      layerIds: p.LAYER_IDS,
      cellCode: p.CELL_CODE,
      commCode: p.COMM_CODE,
      streetCode: p.STREET_CODE,
      distCode: p.DIST_CODE,
      partKeyField: p.KEY_FIELD,
      geom: p.GEOMETRY_OBJECT === undefined
        ? undefined : JSON.stringify(p.GEOMETRY_OBJECT),
      wkid: p.WKID
    }),

    // 16：REGION_NAME不可为空；REGION_TYPE_MIN为最小type而非等值。
    getseniorregionbykeywords: (p) => get('/unity/gis/region/getseniorregionbykeywords', {
      sceneUid: p.SCENE_UID,
      regionName: p.REGION_NAME,
      regionCode: p.REGION_CODE,
      regionType: p.REGION_TYPE_MIN
    }),

    // 补充接口：GEOMETRY_OBJECT 必填；filter 结构未确认，省略。
    getintersectlength: (p) => postJson('/unity/api/gis/geodata/v1/getintersectlength', {
      layerIds: p.LAYER_IDS,
      geometry: JSON.stringify(p.GEOMETRY_OBJECT),
      wkid: p.WKID
    }),

    // 17：此处layerIds无第15项的长度限制，空数组表示不限制图层。
    getsubregionstat: (p) => postJson('/unity/gis/stat/getsubregionstat', {
      sceneUid: p.SCENE_UID,
      regionCode: p.REGION_CODE,
      layerIds: p.LAYER_IDS
    })
  };
}
```

## 填值前的约束

| 模板 | 必须确认 |
| --- | --- |
| 第1项 | PHY_LAYER_ID、允许OUT_FIELDS、FIELD_NAME/FIELD_VALUE；CURRENT_PAGE正整数、PAGE_SIZE为1至2000；适配器支持所用过滤 |
| 第2项 | AGGREGATE_TYPE是合法大小写枚举；非Count有合法COLUMN_NAME；SPATIAL_FUNCTION与GEOMETRY_OBJECT成对；WKID正确 |
| 第3/7/8/13/14项 | 场景、资源包、底图、目录树组件、专题及权限已配置；第8项过滤存在缓存差异 |
| 第4/5项 | 有效拓扑节点号、权重、表配置、目标函数/pgRouting版本；第5项DIR为0/1/2且语义已确认 |
| 第6项 | LAYER_IDS对应同一适用服务，BBOX_VALUES为其坐标系的4个范围数，宽高为正整数 |
| 第9/10项 | XY与索引/POI坐标系一致；第9项有索引文件；第10项有markMap组件及逆向POI配置 |
| 第11/16项 | 区划编码字符串、父层级与最小层级不同；第16项名称不为空 |
| 第12/17项 | 场景可解析资源包，统计表已更新，专题图层范围或父区划范围符合业务需求 |
| 第15项 | LAYER_IDS长度1至10，PG表与源字段已登记，区划过滤字段已预处理；每层最多2000且无法翻页 |

补充 getintersectlength：LAYER_IDS 为非空物理线图层 ID 数组；图层须配置选中字段。GEOMETRY_OBJECT 必填，为已确认格式和坐标的几何对象，由模板序列化为字符串；WKID 与数据一致，不自动投影。每层最多 2000 条，无分页和总长度汇总；长度单位及经纬度测长须验证。

没有填写业务变量时，语法通过不代表请求在运行期有效；本文不提供实际运行结果。
