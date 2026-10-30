// Generated bounded static catalogue. No paths, raw payloads or credentials.
export const CLIENT_CATALOGUE = {
  "schema": "talos.client-catalogue.v1",
  "version": "client-20261015-v1",
  "season": "SS14",
  "runtimeVerified": false,
  "cards": [
    {
      "key": "gift:1",
      "id": "ring",
      "kind": "gift",
      "names": [
        "三首扳指"
      ],
      "name": "三首扳指",
      "condition": "",
      "effect": "随机开最多 3 间牢房（不触发其他效果）",
      "status": "legacy_practice",
      "note": "沿用旧练习效果；不以新配置枚举证明正式效果。",
      "explicit": {
        "EffectId": 51,
        "RewardType": 1201
      }
    },
    {
      "key": "gift:2",
      "id": "horn",
      "kind": "gift",
      "names": [
        "升阶奖励",
        "斗争铜号"
      ],
      "name": "升阶奖励 / 斗争铜号",
      "condition": "",
      "effect": "所有存在可吃目标的囚犯，依次随机吃 1 名可吃目标",
      "status": "conflict",
      "note": "名称或奖励类型枚举与效果文本存在冲突；本地旧练习未据此改写。",
      "explicit": {
        "EffectId": 53,
        "RewardType": 1203
      }
    },
    {
      "key": "gift:3",
      "id": "wine",
      "kind": "gift",
      "names": [
        "赤色佳酿"
      ],
      "name": "赤色佳酿",
      "condition": "",
      "effect": "所有稀有度低于传奇的囚犯，稀有度提升 1 阶",
      "status": "conflict",
      "note": "名称或奖励类型枚举与效果文本存在冲突；本地旧练习未据此改写。",
      "explicit": {
        "EffectId": 52,
        "RewardType": 1202
      }
    },
    {
      "key": "gift:4",
      "id": "brand",
      "kind": "gift",
      "names": [
        "原罪烙印"
      ],
      "name": "原罪烙印",
      "condition": "",
      "effect": "随机选择最多 4 名没有可吃目标的囚犯，调整其代号，使其能找到可吃目标",
      "status": "legacy_practice",
      "note": "沿用旧练习效果；不以新配置枚举证明正式效果。",
      "explicit": {}
    },
    {
      "key": "event:201",
      "id": "heavy",
      "kind": "event",
      "names": [
        "重刑犯"
      ],
      "name": "重刑犯",
      "condition": "",
      "effect": "随机开 1 间牢房，其中囚犯稀有度至少为传奇（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {}
    },
    {
      "key": "event:202",
      "id": "freedom",
      "kind": "event",
      "names": [
        "自由的滋味"
      ],
      "name": "自由的滋味",
      "condition": "",
      "effect": "随机开 3 间牢房（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 202
      }
    },
    {
      "key": "event:203",
      "id": "scarce",
      "kind": "event",
      "names": [
        "暗箱操作"
      ],
      "name": "暗箱操作",
      "condition": "",
      "effect": "当前牢房中的囚犯，代号定为稀缺代号，稀有度定为至臻（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 203
      }
    },
    {
      "key": "event:211",
      "id": "appetite",
      "kind": "event",
      "names": [
        "食欲大增"
      ],
      "name": "食欲大增",
      "condition": "",
      "effect": "随机选择 1 名稀有度最低的囚犯，连续 5 次尝试使其稀有度提升 1 阶，每次成功概率为 50%",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 211
      }
    },
    {
      "key": "event:212",
      "id": "meal",
      "kind": "event",
      "names": [
        "加餐"
      ],
      "name": "加餐",
      "condition": "",
      "effect": "随机选择最多 3 名囚犯，使其稀有度提升 1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 212
      }
    },
    {
      "key": "event:213",
      "id": "share",
      "kind": "event",
      "names": [
        "有福同享"
      ],
      "name": "有福同享",
      "condition": "",
      "effect": "每存在 1 名同代号的囚犯，当前囚犯稀有度提升 1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 213
      }
    },
    {
      "key": "event:221",
      "id": "enemy",
      "kind": "event",
      "names": [
        "宿敌"
      ],
      "name": "宿敌",
      "condition": "",
      "effect": "随机开 1 间牢房，其中囚犯必定为当前囚犯的可吃目标",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 221
      }
    },
    {
      "key": "event:222",
      "id": "execution",
      "kind": "event",
      "names": [
        "处刑效率"
      ],
      "name": "处刑效率",
      "condition": "",
      "effect": "移除所有被当前囚犯克制的下位囚犯，每移除 1 名，当前囚犯稀有度提升 1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 222
      }
    },
    {
      "key": "event:231",
      "id": "raven",
      "kind": "event",
      "names": [
        "鸦语"
      ],
      "name": "鸦语",
      "condition": "",
      "effect": "探查前方 4 间未开启牢房中囚犯的稀有度",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 231
      }
    },
    {
      "key": "event:232",
      "id": "seek",
      "kind": "event",
      "names": [
        "寻“宝”"
      ],
      "name": "寻“宝”",
      "condition": "",
      "effect": "探查所有稀有度低于稀有的未开启牢房",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 232
      }
    },
    {
      "key": "event:241",
      "id": "passage",
      "kind": "event",
      "names": [
        "暗渠鼠道"
      ],
      "name": "暗渠鼠道",
      "condition": "",
      "effect": "选择任意 1 间牢房（不包含审讯室），移动至该牢房并触发后续内容",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 241
      }
    },
    {
      "key": "event:242",
      "id": "chain",
      "kind": "event",
      "names": [
        "连锁反应"
      ],
      "name": "连锁反应",
      "condition": "",
      "effect": "下次移动时，自动开路径上的所有未开启牢房（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 242
      }
    },
    {
      "key": "event:251",
      "id": "copy",
      "kind": "event",
      "names": [
        "同罪移押"
      ],
      "name": "同罪移押",
      "condition": "",
      "effect": "将当前牢房中的囚犯复制到随机一间未开启的牢房中",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 251
      }
    },
    {
      "key": "event:252",
      "id": "overreach1",
      "kind": "event",
      "names": [
        "僭越·其一"
      ],
      "name": "僭越·其一",
      "condition": "",
      "effect": "随机使 1 名囚犯的稀有度提升 1 阶\n将【僭越·其二】加入狱中事变，将【僭越·其一】从狱中事变中移除",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 252,
        "Weight": 10
      }
    },
    {
      "key": "event:253",
      "id": "overreach2",
      "kind": "event",
      "names": [
        "僭越·其二"
      ],
      "name": "僭越·其二",
      "condition": "",
      "effect": "随机使 1 名囚犯的稀有度提升 2 阶\n将【僭越·其三】加入狱中事变，将【僭越·其二】从狱中事变中移除",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 253,
        "Weight": 0
      }
    },
    {
      "key": "event:254",
      "id": "overreach3",
      "kind": "event",
      "names": [
        "僭越·其三"
      ],
      "name": "僭越·其三",
      "condition": "",
      "effect": "随机使 2 名囚犯的稀有度提升 2 阶\n将【僭越·其四】加入狱中事变，将【僭越·其三】从狱中事变中移除",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 254,
        "Weight": 0
      }
    },
    {
      "key": "event:255",
      "id": "overreach4",
      "kind": "event",
      "names": [
        "僭越·其四"
      ],
      "name": "僭越·其四",
      "condition": "",
      "effect": "使所有囚犯的稀有度提升 2 阶\n将【僭越·其四】从狱中事变中移除",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 255,
        "Weight": 0
      }
    },
    {
      "key": "tool:101",
      "id": "muzzle",
      "kind": "tool",
      "names": [
        "狂兽的剧痛口枷"
      ],
      "name": "狂兽的剧痛口枷",
      "condition": "场上囚犯不超过 3 名",
      "effect": "吃后，该囚犯稀有度额外 +2 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 101,
        "Weight": 15,
        "Priority": 4006
      }
    },
    {
      "key": "tool:102",
      "id": "hunger",
      "kind": "tool",
      "names": [
        "凶兽的饥饿绞链"
      ],
      "name": "凶兽的饥饿绞链",
      "condition": "每日开始时",
      "effect": "移除稀有度最高的囚犯两侧的囚犯；每移除 1 名囚犯，有 40% 概率使该囚犯稀有度 +1 阶",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 102,
        "Weight": 15,
        "Priority": 6000
      }
    },
    {
      "key": "tool:103",
      "id": "collar",
      "kind": "tool",
      "names": [
        "疯兽的倒刺项圈"
      ],
      "name": "疯兽的倒刺项圈",
      "condition": "囚犯连吃时，有 80% 概率触发",
      "effect": "该囚犯稀有度额外 +1 阶",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 103,
        "Weight": 15,
        "Priority": 4007
      }
    },
    {
      "key": "tool:104",
      "id": "revenge",
      "kind": "tool",
      "names": [
        "复仇者之匣"
      ],
      "name": "复仇者之匣",
      "condition": "吃后，有 30% 概率触发",
      "effect": "随机开1 间牢房，其中囚犯必定可被当前囚犯吃（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 104,
        "Weight": 15,
        "Priority": 4012
      }
    },
    {
      "key": "tool:105",
      "id": "cage",
      "kind": "tool",
      "names": [
        "拥挤兽笼"
      ],
      "name": "拥挤兽笼",
      "condition": "囚犯被吃后，有 40% 概率触发",
      "effect": "该囚犯所在的牢房立即被开（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 105,
        "Priority": 4011
      }
    },
    {
      "key": "tool:106",
      "id": "whip",
      "kind": "tool",
      "names": [
        "棘刺铁鞭"
      ],
      "name": "棘刺铁鞭",
      "condition": "每日目的地选项 -1；吃后，有 35% 概率触发",
      "effect": "该囚犯稀有度额外 +1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 106,
        "Priority": 4008
      }
    },
    {
      "key": "tool:107",
      "id": "saw",
      "kind": "tool",
      "names": [
        "锈锯"
      ],
      "name": "锈锯",
      "condition": "吃后，有 25% 概率触发",
      "effect": "该囚犯稀有度额外 +1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 107,
        "Priority": 4009
      }
    },
    {
      "key": "tool:111",
      "id": "blacklist",
      "kind": "tool",
      "names": [
        "执刑官的黑名册"
      ],
      "name": "执刑官的黑名册",
      "condition": "未开的牢房不超过 4 时，开后",
      "effect": "随机使 2 名囚犯稀有度 +1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 111,
        "Weight": 15
      }
    },
    {
      "key": "tool:112",
      "id": "keys",
      "kind": "tool",
      "names": [
        "遗落的钥匙串"
      ],
      "name": "遗落的钥匙串",
      "condition": "开后，有 80% 概率触发",
      "effect": "同时开两侧的牢房（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 112,
        "Weight": 15,
        "Priority": 3003
      }
    },
    {
      "key": "tool:113",
      "id": "coin",
      "kind": "tool",
      "names": [
        "手足的命运硬币"
      ],
      "name": "手足的命运硬币",
      "condition": "每日开始时，若场上存在相同囚犯，有 80% 概率触发",
      "effect": "随机移除 1 名相同囚犯，再从剩余的相同囚犯中随机选择 1 名，使其稀有度 +2 阶",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 113,
        "Weight": 15,
        "Priority": 6001
      }
    },
    {
      "key": "tool:114",
      "id": "brander",
      "kind": "tool",
      "names": [
        "灼痛的烙铁"
      ],
      "name": "灼痛的烙铁",
      "condition": "开后，有 35% 概率触发",
      "effect": "将当前牢房的囚犯复制到随机 1 间未开启牢房中（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 114,
        "Weight": 15,
        "Priority": 3002
      }
    },
    {
      "key": "tool:115",
      "id": "badge",
      "kind": "tool",
      "names": [
        "重刑铭牌"
      ],
      "name": "重刑铭牌",
      "condition": "开后，有 25% 概率触发",
      "effect": "使当前囚犯的稀有度 +1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "Priority": 3001
      }
    },
    {
      "key": "tool:116",
      "id": "forged",
      "kind": "tool",
      "names": [
        "伪造钥匙"
      ],
      "name": "伪造钥匙",
      "condition": "每日目的地选项 -1；开后，有 50% 概率触发",
      "effect": "额外开1 间牢房（不触发其他效果）",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 116,
        "Priority": 3004
      }
    },
    {
      "key": "tool:117",
      "id": "picker",
      "kind": "tool",
      "names": [
        "挑拣钩"
      ],
      "name": "挑拣钩",
      "condition": "开后",
      "effect": "不会出现稀有度为普通的囚犯",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 117,
        "Priority": 3000
      }
    },
    {
      "key": "tool:121",
      "id": "guillotine",
      "kind": "tool",
      "names": [
        "替罪人的断头台"
      ],
      "name": "替罪人的断头台",
      "condition": "换时，场上至少存在 2 名其他囚犯",
      "effect": "随机移除 2 名其他囚犯，使换后的囚犯稀有度必定提升",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 121,
        "Weight": 15,
        "Priority": 5004
      }
    },
    {
      "key": "tool:122",
      "id": "axe",
      "kind": "tool",
      "names": [
        "狱卒的行刑巨斧"
      ],
      "name": "狱卒的行刑巨斧",
      "condition": "换后，若稀有度提升",
      "effect": "随机开2 间牢房",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 122,
        "Weight": 15,
        "Priority": 5008
      }
    },
    {
      "key": "tool:123",
      "id": "coffin",
      "kind": "tool",
      "names": [
        "切开的人形棺"
      ],
      "name": "切开的人形棺",
      "condition": "该囚犯的上位囚犯和下位囚犯数量相等",
      "effect": "本次换后，囚犯稀有度额外 +2 阶",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 123,
        "Weight": 15,
        "Priority": 5005
      }
    },
    {
      "key": "tool:124",
      "id": "scales",
      "kind": "tool",
      "names": [
        "典狱官的天平"
      ],
      "name": "典狱官的天平",
      "condition": "换后，有 80% 概率触发",
      "effect": "探查未开启牢房中，随机 1 名稀有度最高的囚犯",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 124,
        "Weight": 15,
        "Priority": 5003
      }
    },
    {
      "key": "tool:125",
      "id": "rope",
      "kind": "tool",
      "names": [
        "绞首绳"
      ],
      "name": "绞首绳",
      "condition": "换后",
      "effect": "不会出现稀有度为普通和魔法的囚犯",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 125,
        "Priority": 5001
      }
    },
    {
      "key": "tool:126",
      "id": "fire",
      "kind": "tool",
      "names": [
        "火刑柱"
      ],
      "name": "火刑柱",
      "condition": "每日目的地选项 -1；稀有度低于传奇的囚犯被换后，有 40% 概率触发",
      "effect": "将囚犯稀有度变为传奇",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 126,
        "Priority": 5002
      }
    },
    {
      "key": "tool:127",
      "id": "iron",
      "kind": "tool",
      "names": [
        "铁杵"
      ],
      "name": "铁杵",
      "condition": "换后",
      "effect": "囚犯保留原代号",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 127,
        "Priority": 5006
      }
    },
    {
      "key": "tool:131",
      "id": "shortchain",
      "kind": "tool",
      "names": [
        "短链脚镣"
      ],
      "name": "短链脚镣",
      "condition": "单次移动不超过 3 格时，有 50% 概率触发",
      "effect": "随机开1 间牢房（不触发其他效果）",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 131,
        "Priority": 7003,
        "BuildWeightInc": 0
      }
    },
    {
      "key": "tool:132",
      "id": "longchain",
      "kind": "tool",
      "names": [
        "长链脚镣"
      ],
      "name": "长链脚镣",
      "condition": "单次移动 4 格及以上时，有 50% 概率触发",
      "effect": "随机使 1 名囚犯稀有度 +1 阶",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 132,
        "Priority": 7004,
        "BuildWeightInc": 0
      }
    },
    {
      "key": "tool:141",
      "id": "tusktool",
      "kind": "tool",
      "names": [
        "恶欲铁钳：巨象"
      ],
      "name": "恶欲铁钳：巨象",
      "condition": "每日开始时",
      "effect": "随机为 1 间巨象所在牢房添加象牙标记",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 141,
        "Weight": 5,
        "Priority": 6005,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 143,
          "2": 144,
          "3": 145,
          "4": 146,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:142",
      "id": "hammer",
      "kind": "tool",
      "names": [
        "象脚重锤：巨象"
      ],
      "name": "象脚重锤：巨象",
      "condition": "巨象吃时",
      "effect": "巨象可吃高稀有度的克制囚犯，吃后稀有度提升至被吃目标稀有度 +2 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 142,
        "Weight": 5,
        "Priority": 4003,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 143,
          "2": 144,
          "3": 145,
          "4": 146,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:143",
      "id": "trap",
      "kind": "tool",
      "names": [
        "染红的捕兽夹：狂狮"
      ],
      "name": "染红的捕兽夹：狂狮",
      "condition": "停留在狂狮牢房",
      "effect": "在决策选项中增加寻猎，可为可吃目标添加猎物标记",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 143,
        "Weight": 5,
        "Priority": 6003,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 145,
          "4": 146,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:144",
      "id": "crown",
      "kind": "tool",
      "names": [
        "牢中王的铁冠：狂狮"
      ],
      "name": "牢中王的铁冠：狂狮",
      "condition": "狂狮吃时",
      "effect": "狂狮可吃任意同稀有度囚犯，吃后稀有度额外 +2 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 144,
        "Weight": 5,
        "Priority": 4004,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 145,
          "4": 146,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:145",
      "id": "scratchtool",
      "kind": "tool",
      "names": [
        "脏污铁爪：头狼"
      ],
      "name": "脏污铁爪：头狼",
      "condition": "每日开始时",
      "effect": "随机为 1 间未开启的牢房添加划痕标记",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 145,
        "Weight": 5,
        "Priority": 6004,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 143,
          "4": 144,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:146",
      "id": "cleaver",
      "kind": "tool",
      "names": [
        "狼牙铡刀：头狼"
      ],
      "name": "狼牙铡刀：头狼",
      "condition": "头狼吃时",
      "effect": "头狼可吃低稀有度的克制囚犯，吃后触发欺压",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 146,
        "Weight": 5,
        "Priority": 4001,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 143,
          "4": 144,
          "5": 147,
          "6": 148
        }
      }
    },
    {
      "key": "tool:147",
      "id": "nest",
      "kind": "tool",
      "names": [
        "蠕动铁盒：硕鼠"
      ],
      "name": "蠕动铁盒：硕鼠",
      "condition": "每日开始时",
      "effect": "随机为 1 间未开启的牢房添加鼠巢标记",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 147,
        "Weight": 5,
        "Priority": 6002,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 143,
          "4": 144,
          "5": 145,
          "6": 146
        }
      }
    },
    {
      "key": "tool:148",
      "id": "rathead",
      "kind": "tool",
      "names": [
        "鼠头串：硕鼠"
      ],
      "name": "鼠头串：硕鼠",
      "condition": "硕鼠吃时",
      "effect": "硕鼠可吃同稀有度的硕鼠，吃后稀有度额外 +1 阶",
      "status": "local_practice",
      "note": "触发条件与主效果已接入；抽样、叠加时序及操作成本仍采用练习设置。",
      "explicit": {
        "EffectId": 148,
        "Weight": 5,
        "Priority": 4002,
        "UnlockParam": 10,
        "BuildWeightInc": 40,
        "Exclude": {
          "1": 141,
          "2": 142,
          "3": 143,
          "4": 144,
          "5": 145,
          "6": 146
        }
      }
    },
    {
      "key": "special:301",
      "id": "abuse",
      "kind": "special",
      "names": [
        "滥权"
      ],
      "name": "滥权",
      "condition": "",
      "effect": "每次停留到审讯室时，自动额外触发一次煽动和赏赐",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 301,
        "Weight": 35,
        "Priority": 7000,
        "UnlockParam": 8,
        "BuildWeightInc": 0,
        "Exclude": {
          "1": 302,
          "2": 303,
          "3": 304
        }
      }
    },
    {
      "key": "special:302",
      "id": "luxury",
      "kind": "special",
      "names": [
        "奢靡"
      ],
      "name": "奢靡",
      "condition": "",
      "effect": "获得典狱长的珍藏时，可以额外选择 1 次",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 302,
        "Weight": 35,
        "Priority": 8000,
        "UnlockParam": 8,
        "BuildWeightInc": 0,
        "Exclude": {
          "1": 301,
          "2": 303,
          "3": 304
        }
      }
    },
    {
      "key": "special:303",
      "id": "ironlaw",
      "kind": "special",
      "names": [
        "铁律"
      ],
      "name": "铁律",
      "condition": "",
      "effect": "本轮玩法持续天数延长至 30 天",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 303,
        "Priority": 1000,
        "UnlockParam": 8,
        "BuildWeightInc": 0,
        "Exclude": {
          "1": 301,
          "2": 302,
          "3": 304
        }
      }
    },
    {
      "key": "special:304",
      "id": "arena",
      "kind": "special",
      "names": [
        "囚徒困斗"
      ],
      "name": "囚徒困斗",
      "condition": "",
      "effect": "囚犯可吃低稀有度的克制囚犯；吃后，自身代号不再随机转变",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "EffectId": 304,
        "Weight": 10,
        "Priority": 4010,
        "UnlockParam": 8,
        "BuildWeightInc": 0,
        "Exclude": {
          "1": 301,
          "2": 302,
          "3": 303
        }
      }
    },
    {
      "key": "goal:1",
      "id": "goal1",
      "kind": "goal",
      "names": [
        "目标：困兽称王"
      ],
      "name": "目标：困兽称王",
      "condition": "",
      "effect": "至少 1 名囚犯的稀有度达到至臻",
      "status": "legacy_practice",
      "note": "沿用至臻阶段目标练习；开局从5种目标加权选取尚未接入。",
      "explicit": {
        "TaskType": 1101,
        "ProgressParam": 205
      }
    },
    {
      "key": "goal:2",
      "id": "goal2",
      "kind": "goal",
      "names": [
        "目标：弱肉强食"
      ],
      "name": "目标：弱肉强食",
      "condition": "",
      "effect": "累计完成 4 次吃",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "TaskType": 1102,
        "ProgressParam": 4
      }
    },
    {
      "key": "goal:3",
      "id": "goal3",
      "kind": "goal",
      "names": [
        "目标：牢门之后"
      ],
      "name": "目标：牢门之后",
      "condition": "",
      "effect": "累计开 10 间牢房",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "TaskType": 1103
      }
    },
    {
      "key": "goal:4",
      "id": "goal4",
      "kind": "goal",
      "names": [
        "目标：暗流涌动"
      ],
      "name": "目标：暗流涌动",
      "condition": "",
      "effect": "累计触发 3 次狱中事变",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "ProgressParam": 3
      }
    },
    {
      "key": "goal:5",
      "id": "goal5",
      "kind": "goal",
      "names": [
        "目标：巡狱之路"
      ],
      "name": "目标：巡狱之路",
      "condition": "",
      "effect": "累计移动 18 格",
      "status": "catalogue_only",
      "note": "本批仅供查阅，尚未加入可玩池。",
      "explicit": {
        "TaskType": 1105,
        "ProgressParam": 18
      }
    }
  ],
  "parameters": [
    {
      "id": 10002,
      "value": "1",
      "description": {
        "base": "快捷操作模块"
      }
    },
    {
      "id": 10004,
      "value": "6",
      "description": {
        "base": "目标"
      }
    },
    {
      "id": 10006,
      "value": "4",
      "description": {
        "base": "狱中事变"
      }
    },
    {
      "id": 10008,
      "value": "10",
      "description": {
        "base": "赛季罗盘"
      }
    },
    {
      "id": 302,
      "value": "0",
      "description": {
        "base": "#!玩家初始格"
      }
    },
    {
      "id": 306,
      "value": "1",
      "description": {
        "base": "#!骰子点数下限"
      }
    },
    {
      "id": 310,
      "value": "1",
      "description": {
        "base": "#!棋盘最小事变标记数"
      }
    },
    {
      "id": 312,
      "value": "206",
      "description": {
        "base": "#!彩色品质枚举值"
      }
    },
    {
      "id": 10302,
      "value": "UI_S16Gameplay_Action_BgGreen",
      "description": {
        "base": "换"
      }
    },
    {
      "id": 10304,
      "value": "UI_S16Gameplay_Action_BgGrey",
      "description": {
        "base": "结束"
      }
    },
    {
      "id": 10306,
      "value": "UI_S16Gameplay_Action_BgYellow",
      "description": {
        "base": "赏赐"
      }
    },
    {
      "id": 320,
      "value": "3",
      "description": {
        "base": "#!开局自选遗物候选数量，必须为正"
      }
    },
    {
      "id": 102,
      "value": "12",
      "description": {
        "base": "#!进入玩法消耗门票"
      }
    },
    {
      "id": 104,
      "value": "990017",
      "description": {
        "base": "#!门票的item_base Id"
      }
    },
    {
      "id": 106,
      "value": "160",
      "description": {
        "base": "#!异界特殊事件触发概率(万分比"
      }
    },
    {
      "id": 108,
      "value": "100",
      "description": {
        "base": "#!异界特殊事件-事件1权重"
      }
    },
    {
      "id": 112,
      "value": "6",
      "description": {
        "base": "#!终局复活次数"
      }
    },
    {
      "id": 10102,
      "value": "400",
      "description": {
        "base": "遮幕换日停留时长（毫秒）"
      }
    },
    {
      "id": 114,
      "value": "10",
      "description": {
        "base": "#!终局宝箱基础上限（绮彩奖励数量上限）"
      }
    },
    {
      "id": 10104,
      "value": "40",
      "description": {}
    },
    {
      "id": 130,
      "value": "2320101",
      "description": {
        "base": "#!终局无混乱卡惩罚\"降低掉落\"词缀map_modifierID"
      }
    },
    {
      "id": 132,
      "value": "1:2320201;84:2320202;85:2320203;86:2320204;87:2320205;88:2320206;89:2320207;90:2320208",
      "description": {
        "base": "#!S16终局-地图等级和掉落数量的映射（map modifier）"
      }
    },
    {
      "id": 134,
      "value": "82;83;84;85",
      "description": {
        "base": "#!S16终局-时刻7地图关卡等级列表"
      }
    },
    {
      "id": 162,
      "value": "12",
      "description": {
        "base": "#!特殊主题保底局数"
      }
    },
    {
      "id": 172,
      "value": "109032",
      "description": {
        "base": "#!异界-隐藏boss翻倍掉落载体ID"
      }
    },
    {
      "id": 174,
      "value": "109034",
      "description": {
        "base": "#!终局-隐藏boss普通掉落载体ID"
      }
    },
    {
      "id": 180,
      "value": "10330",
      "description": {
        "base": "#!蓝赛季罗盘item base ID"
      }
    },
    {
      "id": 182,
      "value": "10332",
      "description": {
        "base": "#!金赛季罗盘item base ID"
      }
    },
    {
      "id": 10402,
      "value": "UI_Img_S16Gameplay_Jail_Icon_Quest_Lite",
      "description": {
        "base": "触发狱中事变"
      }
    },
    {
      "id": 10404,
      "value": "UI_S16Gameplay_Action_06",
      "description": {
        "base": "触发赏赐"
      }
    },
    {
      "id": 192,
      "value": "2320102",
      "description": {
        "base": "#!多倍模式-额外掉落数量词缀map_modifierID"
      }
    },
    {
      "id": 194,
      "value": "3",
      "description": {
        "base": "#!多倍模式-单次赛季罗盘消耗数量"
      }
    },
    {
      "id": 202,
      "value": "UI_S16Gameplay_HUDBox_02",
      "description": {
        "base": "魔法",
        "zhCN": "魔法"
      }
    },
    {
      "id": 204,
      "value": "UI_S16Gameplay_HUDBox_04",
      "description": {
        "base": "传奇",
        "zhCN": "传奇"
      }
    },
    {
      "id": 206,
      "value": "UI_S16Gameplay_HUDBox_06",
      "description": {
        "base": "绮彩"
      }
    },
    {
      "id": 10202,
      "value": "UI_S16Gameplay_Route_Bg01",
      "description": {
        "base": "去%s号"
      }
    },
    {
      "id": 10001,
      "value": "1",
      "description": {
        "base": "加速模块"
      }
    },
    {
      "id": 10003,
      "value": "1",
      "description": {}
    },
    {
      "id": 10005,
      "value": "2",
      "description": {
        "base": "刑具"
      }
    },
    {
      "id": 10007,
      "value": "8",
      "description": {
        "base": "绞肉模式"
      }
    },
    {
      "id": 301,
      "value": "16",
      "description": {
        "base": "#!棋盘格数"
      }
    },
    {
      "id": 303,
      "value": "0",
      "description": {
        "base": "#!审讯室格子索引"
      }
    },
    {
      "id": 305,
      "value": "3",
      "description": {
        "base": "#!每回合骰子候选数量"
      }
    },
    {
      "id": 307,
      "value": "6",
      "description": {
        "base": "#!骰子点数上限"
      }
    },
    {
      "id": 309,
      "value": "4",
      "description": {
        "base": "#!开局随机开房数"
      }
    },
    {
      "id": 311,
      "value": "1",
      "description": {
        "base": "#!搏斗胜利提升品质级数"
      }
    },
    {
      "id": 10301,
      "value": "UI_S16Gameplay_Action_BgRed",
      "description": {
        "base": "吃"
      }
    },
    {
      "id": 10303,
      "value": "UI_S16Gameplay_Action_BgGreen",
      "description": {
        "base": "寻猎"
      }
    },
    {
      "id": 10305,
      "value": "UI_S16Gameplay_Action_BgYellow",
      "description": {
        "base": "煽动"
      }
    },
    {
      "id": 321,
      "value": "1",
      "description": {
        "base": "#!开局按权重发放的任务数量，0 合法"
      }
    },
    {
      "id": 101,
      "value": "828",
      "description": {
        "base": "#!门票的 money id"
      }
    },
    {
      "id": 103,
      "value": "48",
      "description": {
        "base": "#!门票可储存数量上限"
      }
    },
    {
      "id": 107,
      "value": "100",
      "description": {
        "base": "#!异界特殊事件保底触发次数"
      }
    },
    {
      "id": 109,
      "value": "0",
      "description": {
        "base": "#!异界特殊事件-事件2权重"
      }
    },
    {
      "id": 10101,
      "value": "4",
      "description": {
        "base": "加速挡位倍率"
      }
    },
    {
      "id": 113,
      "value": "235501",
      "description": {
        "base": "#!终局关卡 levelId"
      }
    },
    {
      "id": 10103,
      "value": "string",
      "description": {
        "base": "{\"version\":1,\"board\":[{\"cell\":4,\"species\":104,\"rating\":201},{\"cell\":7,\"species\":102,\"rating\":202},{\"cell\":12,\"species\":101,\"rating\":203}],\"turns\":[{\"turn\":1,\"mode\":\"script\",\"steps\":[{\"options\":[{\"op\":\"dice\",\"value\":2}],\"pick\":{\"op\":\"dice\",\"value\":2},\"spawn\":[{\"cell\":2,\"species\":101,\"rating\":201}]},{\"options\":[{\"op\":\"endCell\"}],\"pick\":{\"op\":\"endCell\"}}]},{\"turn\":2,\"mode\":\"script\",\"steps\":[{\"options\":[{\"op\":\"dice\",\"value\":2},{\"op\":\"dice\",\"value\":3},{\"op\":\"dice\",\"value\":6}],\"pick\":{\"op\":\"dice\",\"value\":2}},{\"options\":[{\"op\":\"devour\",\"cell\":2},{\"op\":\"endCell\"}],\"pick\":{\"op\":\"devour\",\"cell\":2},\"spawn\":[{\"cell\":2},{\"cell\":4,\"species\":103,\"rating\":202}]}]},{\"turn\":3,\"disabledOps\":[\"execute\"],\"steps\":[{\"options\":[{\"op\":\"dice\",\"value\":1},{\"op\":\"dice\",\"value\":3},{\"op\":\"dice\",\"value\":9}]}]},{\"turn\":4,\"disabledOps\":[\"execute\"]},{\"turn\":5,\"disabledOps\":[\"execute\"]},{\"turn\":6,\"disabledOps\":[\"execute\"]},{\"turn\":7}]}"
      }
    },
    {
      "id": 131,
      "value": "97401",
      "description": {
        "base": "#!宠物翻倍affix-mappingID"
      }
    },
    {
      "id": 133,
      "value": "82:8004901;84:8004902;85:8004903;86:8004904;87:8004905;88:8004906;89:8004907;90:8004908",
      "description": {
        "base": "#!S16终局-地图等级和难度修改器的映射（map modifier）"
      }
    },
    {
      "id": 135,
      "value": "2320103",
      "description": {
        "base": "#!S16终局-时刻7地图额外燃料掉落数量词缀（map modifier）"
      }
    },
    {
      "id": 161,
      "value": "1200",
      "description": {
        "base": "#!单局出现特殊主题的概率（万分数）"
      }
    },
    {
      "id": 171,
      "value": "109031",
      "description": {
        "base": "#!异界-隐藏boss普通掉落载体ID"
      }
    },
    {
      "id": 173,
      "value": "109033",
      "description": {
        "base": "#!终局-隐藏boss普通掉落载体ID"
      }
    },
    {
      "id": 181,
      "value": "10331",
      "description": {
        "base": "#!紫赛季罗盘item base ID"
      }
    },
    {
      "id": 10401,
      "value": "UI_Img_S16Gameplay_Jail_Icon_Eat",
      "description": {
        "base": "可吃"
      }
    },
    {
      "id": 10403,
      "value": "UI_S16Gameplay_Action_05",
      "description": {
        "base": "触发煽动"
      }
    },
    {
      "id": 191,
      "value": "36",
      "description": {
        "base": "#!多倍模式-进入玩法消耗门票"
      }
    },
    {
      "id": 10405,
      "value": "UI_S16Gameplay_Action_03",
      "description": {
        "base": "寻猎"
      }
    },
    {
      "id": 193,
      "value": "2",
      "description": {
        "base": "#!单倍模式-单次赛季罗盘消耗数量"
      }
    },
    {
      "id": 201,
      "value": "UI_S16Gameplay_HUDBox_01",
      "description": {
        "base": "普通",
        "zhCN": "普通"
      }
    },
    {
      "id": 203,
      "value": "UI_S16Gameplay_HUDBox_03",
      "description": {
        "base": "稀有",
        "zhCN": "稀有"
      }
    },
    {
      "id": 205,
      "value": "UI_S16Gameplay_HUDBox_05",
      "description": {
        "base": "至臻",
        "zhCN": "至臻"
      }
    },
    {
      "id": 10201,
      "value": "UI_S16Gameplay_Route_Bg01",
      "description": {
        "base": "去%s号"
      }
    },
    {
      "id": 10203,
      "value": "UI_S16Gameplay_Route_Bg02",
      "description": {
        "base": "去审讯室"
      }
    }
  ],
  "limits": [
    "未合并共享默认值。",
    "静态字段不证明服务端已启用。",
    "权重不等于概率；解锁和互斥字段仅留待核。",
    "未实现的卡不进入可玩池。"
  ]
};
