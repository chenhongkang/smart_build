# -*- coding: utf-8 -*-
"""根据城管秩序高保真页面的静态数据，生成建库建表及每表 200 条数据的 SQL。"""
from datetime import date, datetime, timedelta
import random

DB = "smart_city_order"
ROWS = 200
END_DATE = date(2026, 11, 24)
START_DATE = END_DATE - timedelta(days=ROWS - 1)
rnd = random.Random(20261124)


def q(value):
    if value is None:
        return "NULL"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def day(offset):
    return START_DATE + timedelta(days=offset)


def stamp(d, h=9, m=0, s=0):
    return f"{d.isoformat()} {h:02d}:{m:02d}:{s:02d}"


out = []
add = out.append
add("-- 智慧城市运行中心 · 城管秩序：根据高保真页面数据块生成")
add("-- 9 张业务表，每表 200 条记录；可重复执行（先 DROP 后 CREATE）。")
add(f"CREATE DATABASE IF NOT EXISTS `{DB}` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
add(f"USE `{DB}`;")
add("SET NAMES utf8mb4;")
add("")


def table(name, ddl, columns, rows):
    add(f"DROP TABLE IF EXISTS `{name}`;")
    add(f"CREATE TABLE `{name}` (")
    add(ddl.rstrip())
    add(") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;")
    if not rows:
        return
    add(f"INSERT INTO `{name}` ({', '.join('`' + c + '`' for c in columns)}) VALUES")
    values = []
    for row in rows:
        values.append("(" + ", ".join(q(v) for v in row) + ")")
    add(",\n".join(values) + ";")
    add("")


# 1. 顶部 KPI
rows = []
for i in range(ROWS):
    d = day(i)
    if i == 0:
        filed, closed, index, htc, alerts = 1470, 1200, 92.40, 6, 2
    else:
        filed = 1470 + rnd.randint(-80, 120)
        closed = int(filed * rnd.uniform(0.76, 0.88))
        index = round(rnd.uniform(88.5, 96.5), 2)
        htc = rnd.randint(3, 8)
        alerts = rnd.randint(0, 6)
    rows.append((d.isoformat(), filed, closed, index, htc, alerts))
table(
    "kpi_daily",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  filed_total INT NOT NULL DEFAULT 0 COMMENT '立案累计',
  closed_total INT NOT NULL DEFAULT 0 COMMENT '结案累计',
  order_index DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT '秩序指数',
  high_type_count INT NOT NULL DEFAULT 0 COMMENT '高发类型数',
  alert_count INT NOT NULL DEFAULT 0 COMMENT '预警数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_kpi_date (stat_date)""",
    ["stat_date", "filed_total", "closed_total", "order_index", "high_type_count", "alert_count"],
    rows,
)

# 2. 处置指标
rows = []
for i in range(ROWS):
    d = day(i)
    if i == 0:
        vals = (1524, 1298, 1470, 1200, 1341, 1124)
    else:
        reported = 1524 + rnd.randint(-120, 180)
        disposed = int(reported * rnd.uniform(0.78, 0.92))
        filed = int(reported * rnd.uniform(0.88, 0.99))
        closed = int(filed * rnd.uniform(0.74, 0.88))
        patrol = 1341 + rnd.randint(-100, 160)
        completed = int(patrol * rnd.uniform(0.76, 0.90))
        vals = (reported, disposed, filed, closed, patrol, completed)
    rows.append((d.isoformat(),) + vals)
table(
    "disposal_daily",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  reported_count INT NOT NULL DEFAULT 0 COMMENT '上报数',
  disposed_count INT NOT NULL DEFAULT 0 COMMENT '处置数',
  filed_count INT NOT NULL DEFAULT 0 COMMENT '立案数',
  closed_count INT NOT NULL DEFAULT 0 COMMENT '结案数',
  patrol_count INT NOT NULL DEFAULT 0 COMMENT '巡查数',
  completed_count INT NOT NULL DEFAULT 0 COMMENT '办结数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_disposal_date (stat_date)""",
    ["stat_date", "reported_count", "disposed_count", "filed_count", "closed_count", "patrol_count", "completed_count"],
    rows,
)

# 3. 案件指标趋势（折线图：受理/立案/结案）
times = ["13:00", "14:00", "15:00", "16:00", "17:00"]
accepted_base = [40, 120, 90, 110, 150]
filed_base = [60, 150, 70, 130, 160]
closed_base = [90, 130, 80, 120, 140]
rows = []
for i in range(ROWS):
    slot = i % 5
    d = day(i // 5)
    if i < 5:
        a, f, c = accepted_base[slot], filed_base[slot], closed_base[slot]
    else:
        a, f, c = (rnd.randint(30, 170), rnd.randint(40, 180), rnd.randint(40, 170))
    rows.append((d.isoformat(), times[slot], a, f, c))
table(
    "case_trend",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  stat_time VARCHAR(5) NOT NULL COMMENT '时段',
  accepted_count INT NOT NULL DEFAULT 0 COMMENT '受理数',
  filed_count INT NOT NULL DEFAULT 0 COMMENT '立案数',
  closed_count INT NOT NULL DEFAULT 0 COMMENT '结案数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_trend_slot (stat_date, stat_time),
  KEY idx_trend_date (stat_date)""",
    ["stat_date", "stat_time", "accepted_count", "filed_count", "closed_count"],
    rows,
)

# 4. 高发来源（排行榜）
sources = [("街面秩序", 120), ("市容环境", 120), ("户外广告", 90),
           ("公共设施", 60), ("道路交通", 150), ("垃圾处理", 19)]
rows = []
for i in range(ROWS):
    name, base = sources[i % len(sources)]
    cnt = base if i < len(sources) else max(1, int(base * rnd.uniform(0.6, 1.4)))
    rows.append((day(i // 5).isoformat(), name, cnt, i % len(sources) + 1))
table(
    "high_source",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  source_name VARCHAR(50) NOT NULL COMMENT '来源/问题类别',
  case_count INT NOT NULL DEFAULT 0 COMMENT '案件数',
  sort_no INT NOT NULL DEFAULT 0 COMMENT '榜单排序',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_source_date (stat_date),
  KEY idx_source_name (source_name)""",
    ["stat_date", "source_name", "case_count", "sort_no"],
    rows,
)

# 5. 高发类型（环形图 + 分类列表）
types = [("街面秩序", 3, 14.00, "#2ee8ff"), ("公共设施", 1, 5.00, "#4a90ff"),
         ("园林绿化设施", 9, 41.00, "#e0a860"), ("环境卫生", 5, 23.00, "#43f0a8"),
         ("宣传广告", 4, 18.00, "#8fa9c0")]
rows = []
for i in range(ROWS):
    name, base, pct, color = types[i % len(types)]
    cnt = base if i < len(types) else max(1, int(base * rnd.uniform(0.5, 1.6)))
    rows.append((day(i // 5).isoformat(), name, cnt, pct if i < len(types) else round(rnd.uniform(3, 45), 2), color))
table(
    "high_type",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  type_name VARCHAR(50) NOT NULL COMMENT '高发类型',
  case_count INT NOT NULL DEFAULT 0 COMMENT '案件数',
  percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT '占比(%)',
  color_hex CHAR(7) NOT NULL DEFAULT '#2ee8ff' COMMENT '图表颜色',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_type_date (stat_date)""",
    ["stat_date", "type_name", "case_count", "percentage", "color_hex"],
    rows,
)

# 6. 高发区域（区县表格）
districts = ["汉阳区", "江岸区", "汉口区", "武昌区", "高新区"]
rows = []
for i in range(ROWS):
    name = districts[i % len(districts)]
    if i < len(districts):
        filed, closed, rate = 505, 460, 86.51
    else:
        filed = 480 + rnd.randint(-60, 120)
        closed = int(filed * rnd.uniform(0.72, 0.94))
        rate = round(closed / filed * 100, 2)
    rows.append((day(i // 5).isoformat(), name, filed, closed, rate))
table(
    "high_area",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  district_name VARCHAR(50) NOT NULL COMMENT '区县',
  filed_count INT NOT NULL DEFAULT 0 COMMENT '立案数',
  closed_count INT NOT NULL DEFAULT 0 COMMENT '结案数',
  close_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT '结案率(%)',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_area_date (stat_date),
  KEY idx_area_district (district_name)""",
    ["stat_date", "district_name", "filed_count", "closed_count", "close_rate"],
    rows,
)

# 7. 热词分析
hot_words = [("油烟扰民", 322, "#2ee8ff"), ("违规停车", 200, "#b98cff"),
             ("噪声扰民", 721, "#43f0a8"), ("加大整治力度", 150, "#ffb14e")]
rows = []
for i in range(ROWS):
    name, base, color = hot_words[i % len(hot_words)]
    heat = base if i < len(hot_words) else max(10, int(base * rnd.uniform(0.5, 1.5)))
    rows.append((day(i // 4).isoformat(), name, heat, color))
table(
    "hot_word",
    """  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  stat_date DATE NOT NULL COMMENT '统计日期',
  keyword VARCHAR(50) NOT NULL COMMENT '热词',
  heat_value INT NOT NULL DEFAULT 0 COMMENT '热度值',
  color_hex CHAR(7) NOT NULL DEFAULT '#2ee8ff' COMMENT '图表颜色',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_hot_date (stat_date)""",
    ["stat_date", "keyword", "heat_value", "color_hex"],
    rows,
)

# 8. 智能预警
alert_samples = [
    ("违法停车", "占道经营投诉", "车辆占道", "天津市河西区", "机动车占用人行道经营，占用面积约12平方米，已通知属地大队到场处置。", "重大"),
    ("APP投诉", "油烟扰民预警", "均瑶大厦", "天津市河西区", "餐饮门店油烟排放超标，周边居民多次投诉，预警等级为重大，建议联合环保部门核查。", "重大"),
    ("噪声扰民", "施工噪声预警", "解放东路", "天津市和平区", "夜间施工噪声超标，累计发生3次，已推送至属地执法部门处理。", "较大"),
    ("垃圾处理", "垃圾堆放预警", "建设路", "天津市南开区", "生活垃圾临时堆放点未及时清运，影响市容环境，建议属地环卫站加派清运车辆。", "一般"),
]
alert_tags = ["违法停车", "APP投诉", "噪声扰民", "垃圾处理", "油烟扰民", "占道经营", "道路破损", "路灯损坏"]
alert_titles = ["占道经营投诉", "油烟扰民预警", "施工噪声预警", "垃圾堆放预警", "道路破损预警", "路灯故障预警"]
streets = ["建设大道", "解放东路", "江汉路", "中山大道", "珞喻路", "航空路", "友谊大道"]
levels = ["一般", "较大", "重大"]
alert_sample_times = ["2023-05-18 16:12:03", "2023-05-18 16:12:03",
                      "2023-05-18 14:30:11", "2023-05-18 09:20:45"]
rows = []
for i in range(ROWS):
    d = day(int(i * 0.35))
    if i < len(alert_sample_times):
        t = datetime.strptime(alert_sample_times[i], "%Y-%m-%d %H:%M:%S")
    else:
        t = datetime(2026, 11, 24, 16, 12, 3) - timedelta(hours=i * 3, minutes=i % 7)
    if i < len(alert_samples):
        tag, title, content, loc, desc, level = alert_samples[i]
    else:
        tag = alert_tags[i % len(alert_tags)]
        title = alert_titles[i % len(alert_titles)]
        district = districts[i % len(districts)]
        content = streets[i % len(streets)]
        loc = f"{district}{content}"
        level = levels[i % len(levels)]
        desc = f"{content}周边发现{tag}问题，已生成预警工单并推送属地执法部门核查处置。"
    rows.append((
        f"W-{t.strftime('%Y%m%d')}-{i+1:03d}", tag, title, stamp(t.date(), t.hour, t.minute, t.second),
        content, loc, desc, level, ["未处置", "处置中", "已处置"][i % 3],
    ))
table(
    "smart_alert",
    """  alert_no VARCHAR(32) NOT NULL COMMENT '预警编号',
  alert_tag VARCHAR(50) NOT NULL COMMENT '预警类型',
  alert_title VARCHAR(100) NOT NULL COMMENT '预警标题',
  alert_time DATETIME NOT NULL COMMENT '发生时间',
  report_content VARCHAR(200) NOT NULL DEFAULT '' COMMENT '上报内容',
  event_address VARCHAR(200) NOT NULL DEFAULT '' COMMENT '事件地址',
  description VARCHAR(500) NOT NULL DEFAULT '' COMMENT '详细描述',
  alert_level VARCHAR(10) NOT NULL DEFAULT '一般' COMMENT '预警等级',
  status VARCHAR(10) NOT NULL DEFAULT '未处置' COMMENT '处置状态',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (alert_no),
  KEY idx_alert_time (alert_time),
  KEY idx_alert_level (alert_level),
  KEY idx_alert_status (status)""",
    ["alert_no", "alert_tag", "alert_title", "alert_time", "report_content", "event_address", "description", "alert_level", "status"],
    rows,
)

# 9. 案件记录（智能预警 · 查看更多弹窗列表）
case_samples = [
    ("非机动车乱停放", "监督员上报", "汉阳区", "街面秩序", "待受理"),
    ("出店经营", "视频巡查", "江岸区", "市容环境", "处理中"),
    ("户外广告破损", "监督员上报", "汉口区", "户外广告", "处置超期"),
    ("路灯损坏", "市民热线", "武昌区", "公共设施", "立案派遣"),
    ("机动车乱停放", "视频巡查", "高新区", "道路交通", "核查结案"),
    ("垃圾堆放", "监督员上报", "汉阳区", "垃圾处理", "处理中"),
    ("占道经营", "APP投诉", "江岸区", "街面秩序", "待受理"),
    ("油烟扰民", "市民热线", "汉口区", "市容环境", "处置超期"),
    ("道路破损", "视频巡查", "高新区", "公共设施", "核查结案"),
    ("违法停车", "监督员上报", "武昌区", "道路交通", "作废"),
    ("店外经营", "APP投诉", "汉阳区", "街面秩序", "处理中"),
    ("广告牌匾乱设", "视频巡查", "江岸区", "户外广告", "立案派遣"),
    ("绿地占用", "监督员上报", "汉口区", "市容环境", "待受理"),
    ("垃圾满溢", "市民热线", "高新区", "垃圾处理", "处理中"),
]
case_types = [c[0] for c in case_samples]
case_sources = ["监督员上报", "视频巡查", "市民热线", "APP投诉"]
categories = ["街面秩序", "市容环境", "户外广告", "公共设施", "道路交通", "垃圾处理"]
statuses = ["待受理", "处理中", "处置超期", "立案派遣", "核查结案", "作废"]
thumb_by_cat = {"街面秩序": "▤", "市容环境": "◈", "户外广告": "▧",
                "公共设施": "◈", "道路交通": "▣", "垃圾处理": "▦"}
# 武汉各区中心经纬度（WGS84），案件坐标在中心附近小范围抖动
district_center = {
    "汉阳区": (114.2677, 30.5492),
    "江岸区": (114.3420, 30.5981),
    "汉口区": (114.2841, 30.5845),
    "武昌区": (114.3275, 30.5543),
    "高新区": (114.4086, 30.4720),
}
case_sample_times = [
    "2026-11-24 15:11:03", "2026-11-24 11:32:08", "2026-11-24 09:20:45",
    "2026-11-23 16:48:12", "2026-11-23 10:15:30", "2026-11-22 14:22:09",
    "2026-11-22 08:10:55", "2026-11-20 19:33:21", "2026-11-20 07:45:00",
    "2026-11-15 13:12:40", "2026-11-15 09:08:17", "2026-11-05 16:55:03",
    "2026-11-05 10:20:11", "2026-10-28 08:44:29",
]
rows = []
for i in range(ROWS):
    d = END_DATE - timedelta(days=int(i * 0.35))
    if i < len(case_sample_times):
        t = datetime.strptime(case_sample_times[i], "%Y-%m-%d %H:%M:%S")
    else:
        t = datetime(2026, 11, 24, 15, 11, 3) - timedelta(hours=i * 5, minutes=i % 13)
    if i < len(case_samples):
        ctype, source, district, cat, status = case_samples[i]
    else:
        ctype = case_types[i % len(case_types)]
        source = case_sources[i % len(case_sources)]
        district = districts[i % len(districts)]
        cat = categories[i % len(categories)]
        status = statuses[i % len(statuses)]
    clng, clat = district_center[district]
    lng = round(clng + rnd.uniform(-0.022, 0.022), 6)
    lat = round(clat + rnd.uniform(-0.018, 0.018), 6)
    rows.append((
        f"20220518{2801+i:04d}", ctype, source, stamp(t.date(), t.hour, t.minute, t.second),
        district, cat, status, thumb_by_cat[cat], lng, lat,
    ))
table(
    "case_record",
    """  case_no VARCHAR(32) NOT NULL COMMENT '案件编号',
  case_type VARCHAR(50) NOT NULL COMMENT '案件类型',
  source VARCHAR(30) NOT NULL COMMENT '上报来源',
  report_time DATETIME NOT NULL COMMENT '上报时间',
  district VARCHAR(30) NOT NULL COMMENT '所属区域',
  category VARCHAR(30) NOT NULL COMMENT '问题分类',
  status VARCHAR(20) NOT NULL COMMENT '处置状态',
  thumb VARCHAR(10) NOT NULL DEFAULT '▣' COMMENT '列表图标',
  longitude DECIMAL(10,6) DEFAULT NULL COMMENT '经度 WGS84',
  latitude DECIMAL(10,6) DEFAULT NULL COMMENT '纬度 WGS84',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (case_no),
  KEY idx_case_time (report_time),
  KEY idx_case_district (district),
  KEY idx_case_category (category),
  KEY idx_case_status (status)""",
    ["case_no", "case_type", "source", "report_time", "district", "category", "status", "thumb", "longitude", "latitude"],
    rows,
)

sql = "\n".join(out) + "\n"
path = "D:/workspace/mcp-demo/view-page-project/sql/city_order_init.sql"
with open(path, "w", encoding="utf-8") as f:
    f.write(sql)
print(f"written {path}, {len(sql)} chars, tables=9, rows_per_table={ROWS}")
