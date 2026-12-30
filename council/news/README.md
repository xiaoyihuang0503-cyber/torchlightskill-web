# 火炬议会｜赛季情报采集与发布

## 范围
正式仓库：xiaoyihuang0503-cyber/torchlightskill-web，main；站点 https://torchlightskill.com/council/news/。
本目录独立于英雄榜、炸策划、Supabase 计票。后续采集任务只允许更新 council/news/data.json、sources.json（账号与来源有新证据时）及该目录的公开交接说明。不要修改 council/index.html、网站根目录、talos、头像或任何数据库。首次接入的导航链接由本次 PR 处理。

## 每轮采集
先读 data.json、sources.json、本说明及 docs/NEW-TOOL-DEPLOYMENT.md。重点跟进当前赛季和下一赛季；以官方公告明确切换赛季。TapTap 游戏公告、暗鸦角落、开发者日志、问题反馈及认证官方版主的公开帖子、公开回复优先；补充官网、官方 B站/YouTube/Steam/抖音/微信公众号、公开 Discord、NGA、百度贴吧、Reddit、Steam 讨论区。仅使用实际可访问的公开资料；遇到登录、验证码、403、访问拒绝、不可读视频字幕时记录缺口，不绕过限制，不宣称已全量覆盖。搜索 SS15 时排除 Supreme Showdown 15 层等同名歧义。初期回看近7天，之后按增量补证，并复查仍在更新的置顶公告。

核实四位官方版主身份以 TapTap roster 为依据。对新出现的暗鸦账号先验证官方身份，保留公开昵称、账号 ID 和来源。官方版主不等于确定是战斗策划，未经证实不标具体岗位。采集公开发言时记录原始发帖者、发言时间、原帖或评论的直接永久链接，若视频则给原片和时间码。历史承诺按主题渐进补齐，旧发言不得冒充新赛季新消息；明确记录“计划/考虑”“已公告”“已实装”“社区反馈”等区别。

## 数据契约（schema_version=1）
data.json 为唯一网页数据入口。items 追加或按稳定 id 修订，保留既有记录；不重复复制旧记录。每条至少 id,type（official/developer/community）,season,title,author,event_at（真实事件或发言时间，北京时间 ISO 或 YYYY-MM-DD）,source_published_at,verified_on,summary,source_url（HTTPS 原始直接链接）,source_title,tags,claim_status。认证公开官方账号使用 account_id；视频内容需要时间码；多个原始来源可放 related_sources。若更新合集中不同事件共用 URL，则 id 还要包含独立的事件时间。更正用 correction_note 和更正日期记录，保留真实历史，不静默改写原发言含义。milestones 可记录已由官方公告确认的后续直播与开服日期。verified_on 只在实际核验时更新。sources.json 维护来源注册表、账号及实际访问覆盖。不要把抓取时间或转发时间当事件时间。

优先独立改写简明摘要，少量必要原话须注明说话人、出处及语境，遵守引用许可，不批量复制完整文章或聊天记录。未经核实爆料不进入公开确认列表；社区条目仅陈述可核实的讨论/反馈存在，明确是玩家观点、不代表官方。过滤个人隐私、人身攻击、外挂广告、无关内容，网页使用 textContent 渲染。不要采集或公开非公开群聊天和个人身份资料。每条发布前检查事件时间、赛季、作者和可打开的原始出处；证据不足仅在运行汇报中记为待补证。

## 发布
若无实质新增或更正，不提交，不重复发布旧新闻。更新前重读 main 最新 blob 和 data.json，去重、核对原文、校验 JSON 及字段。分支从最新 main 创建；仅改 council/news/ 允许的内容文件，创建 PR；检查差异范围、有效 JSON、唯一 ID、HTTPS 来源及已存在新闻是否保留，再按已授权流程 squash merge（使用 head SHA；禁止强推或越过保护）。若冲突或权限不足，报告而非覆盖。核对 GitHub Pages 实际部署和公开 URL，不能访问时区分代码合并与线上验收。每轮报告新增/更新条数、来源、PR/commit、发布验证状态、不可访问来源及最重要的新增消息。不捏造完成度。
