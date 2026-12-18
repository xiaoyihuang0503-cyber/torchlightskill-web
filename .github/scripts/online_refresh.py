"""Publish only verified CN league identity and aggregate index activity.

Usage: python .github/scripts/online_refresh.py poe2/market/pulse.json
No credential, game client or third-party price feed is involved.
"""
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from html import unescape
from http.client import HTTPException
import json
from pathlib import Path
import re
import sys
from unicodedata import normalize
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
import xml.etree.ElementTree as ET


BJ = timezone(timedelta(hours=8))
LEAGUES = "https://poe.game.qq.com/api/trade2/data/leagues"
STARTS = {"瓦尔克拉斯征服者": datetime(2026, 12, 12, 17, tzinfo=BJ)}
SEARCHES = (
    '"流放之路2" "收益" site:bilibili.com when:7d',
    '"流放之路" (收益 OR 时薪 OR 打宝 OR 刷图 OR 搬砖 OR "每小时" OR 速刷 OR 掉率) '
    '(site:bilibili.com OR site:caimogu.cc OR site:douyin.com OR site:tieba.baidu.com) when:7d',
)
SITES = {"bilibili.com", "www.bilibili.com", "m.bilibili.com", "caimogu.cc",
         "www.caimogu.cc", "douyin.com", "www.douyin.com", "tieba.baidu.com"}
KEYWORDS = {
    "origin-parts": r"起源火花|起源摇篮|起源材料|双殿|卖起源核心|刷起源核心",
    "origin-boss": r"神圣仲裁官|起源之塔|炽天使之心",
    "ash-boss": r"灰烬仲裁官|燃石巨塔",
    "citadel-parts": r"城塞|要塞碎片|危机碎片",
    "chaos-fates": r"混沌试炼|混沌大殿|贪婪战书|三命运|命运碎片|刷命运",
    "castaway-gold": r"颠沛领域|漂流者之所|金币图|刷金币",
    "ocean-expedition": r"航海|跑船|海域|开海图|大型探险|宏大先祖秘藏",
    "expedition-map": r"炸坟|挖坟|先祖秘藏日志|探险日志|双红旗",
    "commander-maps": r"派兵|指挥官清图|指挥官刷图|派遣指挥官",
    "ritual-omens": r"驱灵祭坛|驱灵仪式|刷祭祀|祭祀速刷|刷预兆",
}
GAME = re.compile(r"POE\s*2(?!\d)|流放(?:之路)?\s*(?:2(?!\d)|[：:]?\s*降临)", re.I)
EXCLUDE = re.compile(
    r"国际服|台服|美服|外服|上赛季|上个赛季|前赛季|旧赛季|往季|标准服|永久区|专家区|"
    r"复古服|0\.[1-9](?:\D|$)|S\d+赛季|深渊崛起|瓦尔秘殿|阿兹里赛季|"
    r"代练|脚本|工作室|掉线|加速器|卖币|抽奖", re.I)
FARM = re.compile(r"收益|搬砖|时薪|打宝|出货|赚[钱到]|刷钱|每小时|刷王|掉率|刷金币|"
                  r"通货策略|速刷|实测|刷法|策略|掉落|刷图|门票|farm|[0-9]\s*d\s*/\s*h", re.I)
ERRORS = (OSError, HTTPException, ValueError, ET.ParseError, LookupError, RecursionError)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch(url):
    req = Request(url, headers={"User-Agent": "TorchlightSkill/1.0 (+https://torchlightskill.com/poe2/)"})
    with build_opener(NoRedirect).open(req, timeout=25) as response:
        if response.status != 200:
            raise ValueError()
        raw = response.read(2_000_001)
    if not raw or len(raw) > 2_000_000 or b"\0" in raw:
        raise ValueError()
    return raw


def league(raw):
    obj = json.loads(raw)
    rows = obj.get("result") if isinstance(obj, dict) else None
    if not isinstance(rows, list):
        raise ValueError()
    leagues = set()
    for row in rows:
        if not isinstance(row, dict) or row.get("realm") != "poe2":
            continue
        name = row.get("id")
        if not isinstance(name, str) or not name.strip():
            raise ValueError()
        name = name.strip()
        if re.search(r"永久|专家|标准|hardcore|standard|^hc\b", name, re.I):
            continue
        if not re.fullmatch(r"[\u3400-\u9fffA-Za-z0-9 ·：-]{1,64}", name):
            raise ValueError()
        leagues.add(name)
    if len(leagues) != 1:
        raise ValueError()
    return leagues.pop()


def articles(raw, since, at):
    if b"\0" in raw or re.search(br"<!DOCTYPE|<!ENTITY", raw, re.I):
        raise ValueError()
    root = ET.fromstring(raw)
    if root.tag != "rss" or root.find("channel") is None:
        raise ValueError()
    for item in root.findall("channel/item")[:100]:
        source = item.find("source")
        if source is None or urlsplit(source.get("url", "")).netloc.lower() not in SITES:
            continue
        url = item.findtext("link", "").strip().partition("?")[0]
        if not re.fullmatch(r"https://news\.google\.com/rss/articles/[A-Za-z0-9_-]{8,1500}", url):
            continue
        try:
            dt = parsedate_to_datetime(item.findtext("pubDate", ""))
            if not dt.tzinfo or not since <= dt <= at:
                continue
        except (TypeError, ValueError, OverflowError, IndexError):
            continue
        title = normalize("NFKC", unescape(item.findtext("title", "")[:400]))
        title = re.sub(r"\s+-\s+[^-]{1,30}$|_(?:游戏热门视频|哔哩哔哩|流放之路|POE).*", "", title)
        if not GAME.search(title) or EXCLUDE.search(title) or not FARM.search(title):
            continue
        topic = next((key for key, rx in KEYWORDS.items() if re.search(rx, title)), None)
        if topic:
            yield (dt.astimezone(BJ), topic, sha256(url.encode()).digest(),
                   sha256(re.sub(r"\W|_", "", title).casefold().encode()).digest())


def topics(edition, at, get):
    since = max(at - timedelta(days=7), STARTS[edition])
    matches = []
    for query in SEARCHES:
        args = urlencode(dict(q=query, hl="zh-CN", gl="CN", ceid="CN:zh-Hans"))
        matches.extend(articles(get("https://news.google.com/rss/search?" + args), since, at))
    result = {k: {"count": 0, "recent": ""} for k in KEYWORDS}
    seen = set()
    for dt, key, url_id, title_id in sorted(matches, reverse=True):
        repeated = url_id in seen or title_id in seen
        seen.update((url_id, title_id))
        if not repeated:
            result[key]["count"] += 1
            if not result[key]["recent"]:
                result[key]["recent"] = dt.isoformat(timespec="seconds")
    return result


def refresh(path, at=None, get=fetch):
    old = json.loads(path.read_text(encoding="utf-8-sig"))
    edition = old["edition"]
    if edition not in STARTS:
        raise ValueError()
    at = (at or datetime.now(BJ)).astimezone(BJ).replace(microsecond=0)
    try:
        active = league(get(LEAGUES))
    except ERRORS:
        return "league unavailable; retaining the previous check"
    data = dict(edition=edition, active=active, checkedAt=at.isoformat(), topics={}, newsAt="")
    status = "league changed; archived the previous topics"
    if active == edition:
        try:
            data["topics"] = topics(edition, at, get)
            data["newsAt"] = at.isoformat()
            status = "league and topics refreshed"
        except ERRORS:
            status = "league verified; feeds unavailable"
            if old.get("active") == active:
                # Copy only prior aggregate fields. Never forward feed metadata.
                previous = old.get("topics", {})
                for key in KEYWORDS:
                    v = previous.get(key) if isinstance(previous, dict) else None
                    if isinstance(v, dict) and type(v.get("count")) == int and 0 <= v["count"] <= 200:
                        data["topics"][key] = {"count": v["count"], "recent": stamp(v.get("recent"))}
                data["newsAt"] = stamp(old.get("newsAt"))
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    tmp.replace(path)
    return status


def stamp(value):
    try:
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is not None:
            return dt.astimezone(BJ).isoformat(timespec="seconds")
    except (ValueError, TypeError, OverflowError):
        pass
    return ""


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: online_refresh.py path/to/pulse.json")
    try:
        print(refresh(Path(sys.argv[1])))
    except (OSError, ValueError, KeyError, TypeError):
        sys.exit("invalid pulse configuration or write failure")
