# 几何范围内线要素及长度查询接口

服务基址、鉴权及响应外层参见 [公共约定](request-auth.md)，最终以目标部署为准；请求模板见 [调用示例](invocation-examples.md)。

## 1. 接口说明

查询指定线图层中与输入几何范围相交的要素，返回图层配置的属性字段、范围内裁剪几何，以及每个要素在范围内的长度。

| 项目 | 内容 |
| --- | --- |
| 请求方法 | POST |
| 接口路径 | `/unity/api/gis/geodata/v1/getintersectlength` |
| 请求类型 | `application/json` |
| 返回类型 | 按物理图层 ID 分组的要素数组 |

完整地址为服务或网关基础地址加上述路径；部署上下文路径、鉴权方式和统一响应包装以实际环境为准。

## 2. 请求参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `layerIds` | Integer[] | 是 | 物理图层 ID 数组，不得为空；仅处理线图层 |
| `geometry` | String | 是 | 几何 JSON 字符串，支持 GeoJSON、ArcGIS JSON；范围查询建议使用 Polygon |
| `wkid` | Integer | 否 | 坐标系编号；不传时取各图层所属矢量服务的坐标系 |
| `filter` | String | 否 | 属性过滤条件，经过后端过滤解析及字段校验，可省略；来源未给出具体表达式结构，不直接套用其他接口过滤组格式 |

`geometry` 必须是 JSON 字符串，不能直接传 JSON 对象，也不能直接传 WKT。多边形环应闭合。

接口没有执行坐标转换。输入坐标、`wkid` 与图层数据坐标系应保持一致。多个图层使用不同坐标系时，应分别构造对应坐标的请求。

### 请求示例

将 `101` 替换为实际物理图层 ID，坐标替换为实际查询范围。示例使用 EPSG:3857。

```http
POST /unity/api/gis/geodata/v1/getintersectlength
Content-Type: application/json
```

```json
{
  "layerIds": [101],
  "wkid": 3857,
  "geometry": "{\"type\":\"Polygon\",\"coordinates\":[[[0,0],[1000,0],[1000,1000],[0,1000],[0,0]]]}"
}
```

前端构造请求体示例：

```javascript
const body = {
  layerIds: [101],
  wkid: 3857,
  geometry: JSON.stringify({
    type: 'Polygon',
    coordinates: [
      [[0, 0], [1000, 0], [1000, 1000], [0, 1000], [0, 0]],
    ],
  }),
};
```

## 3. 返回数据

控制器业务返回值为 `Map<Integer, Object>`，JSON 对象的键是物理图层 ID，值是对应图层的要素数组。

以下为业务返回值的结构示意，不包含平台统一响应外层。属性字段、数值及数值序列化类型以实际接口返回为准。

```json
{
  "101": [
    {
      "attributes": {
        "id": 1,
        "name": "示例道路",
        "clip_length": 500.0
      },
      "geometry": {
        "paths": [
          [[100, 100], [600, 100]]
        ]
      }
    }
  ],
  "102": []
}
```

| 字段 | 说明 |
| --- | --- |
| 图层 ID，如 `101` | 该图层的命中要素数组；有效图层无命中时返回空数组 |
| `attributes` | 图层配置的选中属性字段，以及计算出的长度字段 |
| `attributes.clip_length` | 当前要素与输入范围相交部分的长度 |
| `geometry` | 裁剪后的几何，转换为 ArcGIS JSON 格式；线几何通常使用 `paths` |

## 4. 计算规则

后端 SQL 使用以下逻辑：

```sql
-- 筛选与输入范围相交的要素
ST_Intersects(line.geom, filter_geom.geom)

-- 计算相交部分的长度
ST_Length(ST_Intersection(line.geom, filter_geom.geom)) AS clip_length

-- 返回相交部分的几何
ST_AsGeoJSON(ST_Intersection(line.geom, filter_geom.geom)) AS geom
```

命中关系为相交，不要求整条线完全包含在范围内。跨越边界的线只计算范围内部分；仅接触边界的要素也可能命中，其相交部分长度可能为 0。

长度单位需结合坐标系及数据库实际执行结果确认，不能统一认定为米。当前 SQL 在 `spatialType == 0` 时将输入范围转换为 geography，但未显式将相交结果转换为 geography 再测长；经纬度场景应先验证测长结果，再用于业务统计。

## 5. 限制及异常情况

- 每个图层最多返回 2000 条，SQL 固定使用 `LIMIT 2000`，当前没有分页参数，也没有固定排序。
- 返回逐要素长度，没有总长度汇总。超过返回上限时，累加返回结果无法得到完整总长度。
- 不存在、没有数据表或非线类型的图层会被跳过，返回结果中可能没有对应图层键。
- 线图层的判定条件为 `layerTypeId % 10 == 2`。
- `layerIds` 为空、`geometry` 为空或无法解析时，会触发参数错误。
- 图层没有配置选中字段时，会报错并提示检查图层字段配置。
- `filter` 中的字段及表达式需通过后端校验。
- 未验证部署环境的鉴权、统一错误码及响应包装，本文不规定其格式。

## 6. 相关接口

| 接口路径 | 功能 |
| --- | --- |
| `/unity/api/gis/geodata/v1/getintersect` | 通用相交查询；线图层同样返回 `clip_length`，面图层返回 `clip_area`，其他图层返回相交几何 |
| `/unity/api/gis/geodata/v1/getintersectarea` | 面图层范围内裁剪面积查询 |

`getintersect` 当前采用 ArcGIS JSON 几何解析路径，其请求几何格式应单独确认，不能直接沿用本接口所有支持的格式。

## 7. 代码依据

以下路径相对于仓库根目录：

- 接口入口：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/api/contaoller/GeoSourceApiController.java`，`getIntersectLength` 方法。
- 请求参数：`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/PgQueryInfo.java`。
- 服务实现：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/GeoSourceServiceImpl.java`，`getIntersectLength`、`parseQueryGeometryWkt`、`convertToFeature` 方法。
- 查询 SQL：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/BusinessCommonGeometryMapper.xml`，`getIntersectLength` 查询。
- 几何解析：`backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/utils/GeometryUtils.java`，`str2Wkt` 方法。
