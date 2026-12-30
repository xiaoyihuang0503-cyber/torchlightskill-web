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


## 栏目与扩展数据约定（2026-12-30）
首页与完整情报页共享 data.json，不为每轮采集另改页面代码。栏目为最新公告、暗鸦发言与回复、赛季热修、国内社区、海外论坛、小道消息。既有 schema_version=1 保持兼容。新增分类使用 category（announcement/statement/hotfix/discussion/rumor），region（CN/global）、language（zh-CN/en/其他）、platform（来源平台）。海外社区保留 source_title 原文标题、原始链接和准确中文摘要；仅是玩家观点的内容使用 claim_status="player_view"，开发者发言必须先核实身份。
可读取原帖正文但只得到缓存相对时间时，仅普通讨论允许 event_at:null、source_published_at:null、date_status:"unknown"；verified_on 记录实际采集核对日期，season:"未确认"。页面明确展示“发帖日期待核实”及采集日期，不把它列为当日新消息、不推断赛季。待取得准确日期后更新原 id。官方公告、回复、热修、传闻不得借此放宽证据要求。
暗鸦发帖与回复分别使用 statement_kind:"post"/"reply"；回复附 reply_to（被回复问题简述）和原回复直链、实际发言时间，可选 quote（短引文）及 commitment_status（承诺状态）。禁止用转述伪造原话。热修必须为 category:"hotfix"、season:"SS数字"、已核实 event_at；维护 hotfix_coverage[season] 的 from/through/records/scope/source_url，按开服至赛季结束持续回补；旧赛季保留，SS15 后自动创建新赛季档案，不用新记录覆盖旧赛季。热修归档按事件日期从早到晚查看。
小道消息仅收录有公开原始帖、实际时间和具体可验证线索的游戏相关传闻，category:"rumor"、type:"community"、claim_status:"unconfirmed"；记录 confidence_note（证据与可信度依据）及 verification_gap（待验证点）；不得混入官宣或传播私人泄露、个人指控。后续证实/辟谣修订同 id 并留更正说明。无合格记录的栏目展示空状态，不能填充虚构内容。
优先跟进国际服 Crow's Corner、Reddit、Steam 讨论、公开 Discord 发言及其他已验证的中外论坛；每轮兼顾最新内容、历史热修覆盖与原帖/回复日期缺口，区分采集日期与发帖日期。原有发布范围与安全约束继续有效。

## 首页呈现与跨赛季档案（2026-12-30 补充）
首页为完整主栏目；主动发言和公开回复独立列表，追踪账号可按身份筛选。回复有被回复的问题、官方摘要和原始出处；未取得证据时保持空态。热修首页显示指定赛季最近三次更新，详情默认按真实事件时间从早到晚；全部赛季模式分组展示。赛季及账号列表从 data.json / sources.json 自动生成，不需为 SS16 等未来赛季另改前端。所有资讯保留原始证据；历史合集中覆盖范围仅指所核实的实际更新时刻，不等于整个赛季无遗漏。

公开集中答疑：在认证账号主动发布的原帖中，若明确归纳并回答玩家问题，可按实际问题建立稳定 id，`statement_kind:"post"`、`response_format:"public_qa"`、`reply_to`（问题摘要），保留官方回应摘要与原帖直链、原始日期；同帖多问题用稳定的主题后缀去重。集中答疑与单条评论回复分开计数、展示，不能将集中答疑冒充评论回复。已承诺的改动仍需后续正式公告或实装记录才能更新为已完成。
