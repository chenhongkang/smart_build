# -*- coding: utf-8 -*-
"""智慧城市运行中心 · 城管秩序后端接口。

读取本地 MySQL smart_city_order，为高保真大屏提供聚合数据和案件筛选接口。
启动：python app.py  （默认监听 127.0.0.1:5000）
"""
from datetime import date, datetime
from decimal import Decimal

import pymysql
from flask import Flask, jsonify, request
from pymysql.cursors import DictCursor

DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "user": "root",
    "password": "root",
    "database": "smart_city_order",
    "charset": "utf8mb4",
    "cursorclass": DictCursor,
}

app = Flask(__name__)
app.json.ensure_ascii = False

KPI_META = [
    ("▤", "立案累计", "filed_total", "c-cyan"),
    ("✓", "结案累计", "closed_total", "c-green"),
    ("◈", "秩序指数", "order_index", "c-purple"),
    ("▦", "高发类型数", "high_type_count", "c-orange"),
    ("⚠", "预警数", "alert_count", "c-pink"),
]
DISPOSAL_META = [
    ("▤", "上报数", "reported_count", "c-cyan"),
    ("▣", "处置数", "disposed_count", "c-orange"),
    ("✓", "立案数", "filed_count", "c-green"),
    ("◈", "结案数", "closed_count", "c-purple"),
    ("⌕", "巡查数", "patrol_count", "c-cyan"),
    ("☑", "办结数", "completed_count", "c-green"),
]
THUMB_BY_CATEGORY = {
    "街面秩序": "▤", "市容环境": "◈", "户外广告": "▧",
    "公共设施": "◈", "道路交通": "▣", "垃圾处理": "▦",
}


@app.after_request
def add_cors(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


@app.errorhandler(Exception)
def handle_error(error):
    app.logger.exception(error)
    return jsonify({"error": str(error)}), 500


def query_all(sql, args=()):
    conn = pymysql.connect(**DB_CONFIG)
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, args)
            return cursor.fetchall()
    finally:
        conn.close()


def query_one(sql, args=()):
    conn = pymysql.connect(**DB_CONFIG)
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, args)
            return cursor.fetchone()
    finally:
        conn.close()


def as_int(value, default=0):
    if value is None:
        return default
    if isinstance(value, Decimal):
        return int(value)
    return int(value)


def fmt_time(value):
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(value, date):
        return value.strftime("%Y-%m-%d 00:00:00")
    return str(value or "")


def build_indicator_trends():
    """案件指标分析三档趋势：当天=最新日5时段；近7/30天=按日汇总。"""
    rows = query_all(
        "SELECT stat_date, stat_time, accepted_count, filed_count, closed_count "
        "FROM case_trend ORDER BY stat_date, stat_time"
    )
    if not rows:
        return {}
    dates = sorted({r["stat_date"] for r in rows})
    result = {}

    def total_of(day_set, key):
        return sum(as_int(r[key]) for r in rows if r["stat_date"] in day_set)

    for label, size in (("当天", 1), ("近7天", 7), ("近30天", 30)):
        selected = dates[-size:]
        previous = dates[-2 * size:-size] if len(dates) >= 2 * size else []
        if label == "当天":
            day_rows = [r for r in rows if r["stat_date"] == selected[-1]]
            times = [r["stat_time"] for r in day_rows]
            accepted = [as_int(r["accepted_count"]) for r in day_rows]
            filed = [as_int(r["filed_count"]) for r in day_rows]
            closed = [as_int(r["closed_count"]) for r in day_rows]
        else:
            times, accepted, filed, closed = [], [], [], []
            for d in selected:
                day_rows = [r for r in rows if r["stat_date"] == d]
                times.append(d.strftime("%m-%d"))
                accepted.append(sum(as_int(r["accepted_count"]) for r in day_rows))
                filed.append(sum(as_int(r["filed_count"]) for r in day_rows))
                closed.append(sum(as_int(r["closed_count"]) for r in day_rows))

        # 上方摘要：期间受理总量 + 与紧邻的等长上一周期对比
        current = total_of(set(selected), "accepted_count")
        if previous:
            # 历史不足一个完整等长周期时按日均对比，避免总量虚高
            base_current = current / len(selected)
            base_prior = total_of(set(previous), "accepted_count") / len(previous)
            delta = round(base_current - base_prior)
            pct = (delta * 100.0 / base_prior) if base_prior else 0.0
            arrow = "↑" if delta > 0 else ("↓" if delta < 0 else "→")
            sign = "+" if delta > 0 else ("-" if delta < 0 else "")
            delta_text = f"{arrow} {abs(delta)} ({sign}{abs(pct):.2f}%)"
            up = delta > 0
        else:
            delta_text, up = "— 暂无对比", False
        result[label] = {
            "times": times,
            "accepted": accepted,
            "filed": filed,
            "closed": closed,
            "total": current,
            "deltaText": delta_text,
            "up": up,
        }
    return result


@app.route("/api/health")
def health():
    row = query_one("SELECT COUNT(*) AS c FROM case_record")
    return jsonify({"ok": True, "database": DB_CONFIG["database"], "case_count": row["c"]})


@app.route("/api/dashboard")
def dashboard():
    """大屏首屏聚合数据，返回结构与页面组件直接对应。"""
    kpi = query_one("SELECT * FROM kpi_daily ORDER BY stat_date DESC LIMIT 1") or {}
    disposal = query_one("SELECT * FROM disposal_daily ORDER BY stat_date DESC LIMIT 1") or {}

    kpis = []
    for icon, label, key, color in KPI_META:
        value = kpi.get(key, 0)
        text = f"{float(value):.2f}" if isinstance(value, Decimal) and key == "order_index" else str(as_int(value))
        kpis.append({"icon": icon, "value": text, "label": label, "color": color})

    disposals = [
        {"icon": icon, "value": str(as_int(disposal.get(key, 0))), "label": label, "color": color}
        for icon, label, key, color in DISPOSAL_META
    ]

    indicator_trends = build_indicator_trends()
    default_trend = indicator_trends.get("当天") or {}
    trend = {k: default_trend.get(k, []) for k in ("times", "accepted", "filed", "closed")}

    source_rows = query_all(
        "SELECT source_name, ROUND(AVG(case_count)) cnt "
        "FROM high_source GROUP BY source_name ORDER BY MIN(id)"
    )
    high_source = [[r["source_name"], as_int(r["cnt"])] for r in source_rows]

    type_rows = query_all(
        "SELECT type_name, ROUND(AVG(case_count)) cnt, MAX(color_hex) color_hex "
        "FROM high_type GROUP BY type_name ORDER BY MIN(id)"
    )
    type_total = sum(as_int(r["cnt"]) for r in type_rows)
    high_type = []
    for r in type_rows:
        num = as_int(r["cnt"])
        pct = round(num * 100.0 / type_total) if type_total else 0
        high_type.append({
            "name": r["type_name"], "value": str(num), "pct": f"{pct}%",
            "color": r["color_hex"], "num": num,
        })

    area_rows = query_all(
        "SELECT district_name, ROUND(AVG(filed_count)) filed, ROUND(AVG(closed_count)) closed, "
        "ROUND(AVG(close_rate), 2) rate FROM high_area GROUP BY district_name ORDER BY MIN(id)"
    )
    high_area = [
        [r["district_name"], as_int(r["filed"]), as_int(r["closed"]), f"{float(r['rate']):.2f}%"]
        for r in area_rows
    ]

    hot_rows = query_all(
        "SELECT keyword, ROUND(AVG(heat_value)) heat, MAX(color_hex) color_hex "
        "FROM hot_word GROUP BY keyword ORDER BY MIN(id)"
    )
    hot_words = [{"name": r["keyword"], "value": as_int(r["heat"]), "color": r["color_hex"]} for r in hot_rows]

    alert_rows = query_all(
        "SELECT alert_tag, alert_title, alert_time, report_content, event_address, description "
        "FROM smart_alert ORDER BY alert_time DESC LIMIT 3"
    )
    alerts = [{
        "tag": r["alert_tag"], "title": r["alert_title"], "time": fmt_time(r["alert_time"]),
        "content": "上报内容：" + (r["report_content"] or ""),
        "loc": "事件地址：" + (r["event_address"] or ""),
        "desc": r["description"] or "",
    } for r in alert_rows]

    return jsonify({
        "kpis": kpis, "disposals": disposals, "trend": trend, "trends": indicator_trends,
        "highSource": high_source, "highType": high_type, "typeTotal": type_total,
        "highArea": high_area, "hotWords": hot_words, "alerts": alerts,
    })


@app.route("/api/cases")
def cases():
    """案件列表：按时间 / 区域 / 类型 / 关键字筛选并分页。"""
    time_filter = request.args.get("time", "全部时间")
    area = request.args.get("area", "全部区域")
    category = request.args.get("type", "全部类型")
    keyword = (request.args.get("keyword") or "").strip()
    try:
        page = max(1, int(request.args.get("page", 1)))
        page_size = max(1, min(100, int(request.args.get("pageSize", 6))))
    except ValueError:
        return jsonify({"error": "page/pageSize 必须为整数"}), 400

    today_row = query_one("SELECT DATE(MAX(report_time)) AS d FROM case_record")
    today = today_row["d"] if today_row and today_row["d"] else date.today()

    where = ["1=1"]
    args = []
    if time_filter == "今日":
        where.append("DATE(report_time) = %s")
        args.append(today)
    elif time_filter == "近7天":
        where.append("DATE(report_time) >= DATE_SUB(%s, INTERVAL 6 DAY)")
        args.append(today)
    elif time_filter == "近30天":
        where.append("DATE(report_time) >= DATE_SUB(%s, INTERVAL 29 DAY)")
        args.append(today)
    if area != "全部区域":
        where.append("district = %s")
        args.append(area)
    if category != "全部类型":
        where.append("category = %s")
        args.append(category)
    if keyword:
        where.append("(case_no LIKE %s OR case_type LIKE %s OR source LIKE %s)")
        args.extend([f"%{keyword}%"] * 3)

    where_sql = " AND ".join(where)
    total = as_int(query_one(f"SELECT COUNT(*) AS c FROM case_record WHERE {where_sql}", tuple(args))["c"])
    rows = query_all(
        f"SELECT case_no, case_type, source, report_time, district, category, status, longitude, latitude "
        f"FROM case_record WHERE {where_sql} ORDER BY report_time DESC LIMIT %s OFFSET %s",
        tuple(args) + (page_size, (page - 1) * page_size),
    )
    items = [{
        "id": r["case_no"], "type": r["case_type"], "source": r["source"],
        "time": fmt_time(r["report_time"]), "area": r["district"],
        "cat": r["category"], "status": r["status"],
        "thumb": THUMB_BY_CATEGORY.get(r["category"], "▣"),
        "lng": float(r["longitude"]) if r["longitude"] is not None else None,
        "lat": float(r["latitude"]) if r["latitude"] is not None else None,
    } for r in rows]

    return jsonify({"total": total, "page": page, "pageSize": page_size, "list": items})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False, use_reloader=False)
