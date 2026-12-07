window.__ModuleLoader__.load({
  id: 'dsh-plugin-workspace-capabilities',
  factory: require => {
    const React = require('react'), h = React.createElement;
    const { Button, Menu, Input, Switch, SegmentedTabs, Tooltip, Toast, Modal, IconSettingsOutlineRegular, IconWarningOutlineRegular, IconChevronDownOutlineRegular } = require('@deepseek-ai/dsh-client-ui-primitives');
    /* i18n:start */
const NS="capabilityDesk";
const zh={
  "设置列表显示、默认启用规则、扫描来源与翻译。": "设置列表显示、默认启用规则、扫描来源与翻译。",
  "Skill 与 MCP 设置": "Skill 与 MCP 设置",
  "关闭": "关闭",
  "完成": "完成",
  "设置分类": "设置分类",
  "常规": "常规",
  "列表显示": "列表显示",
  "记住列表展开状态": "记住列表展开状态",
  "下次打开文件夹时": "下次打开文件夹时",
  "关闭记忆后生效。": "关闭记忆后生效。",
  "全部展开": "全部展开",
  "全部收起": "全部收起",
  "选择条目": "选择条目",
  "已保存。": "已保存。",
  "顶层": "顶层",
  "管理 {p0}": "管理 {p0}",
  "启用文件夹 {p0}": "启用文件夹 {p0}",
  "新建文件夹": "新建文件夹",
  "编辑文件夹": "编辑文件夹",
  "移动到…": "移动到…",
  "解散文件夹": "解散文件夹",
  "全部": "全部",
  "显示方式": "显示方式",
  "文件夹": "文件夹",
  "平铺卡片": "平铺卡片",
  "新建子文件夹": "新建子文件夹",
  "继承全局开关": "继承全局开关",
  "名称": "名称",
  "描述（选填）": "描述（选填）",
  "目标文件夹": "目标文件夹",
  "其中的条目和子文件夹会移至上一级。": "其中的条目和子文件夹会移至上一级。",
  "取消": "取消",
  "创建": "创建",
  "解散": "解散",
  "保存": "保存",
  "已随文件夹「{p0}」停用": "已随文件夹「{p0}」停用",
  "设置默认启用规则、扫描来源与翻译。": "设置默认启用规则、扫描来源与翻译。",
  "设置": "设置",
  "返回 Skill 与 MCP": "返回 Skill 与 MCP",
  "默认启用规则": "默认启用规则",
  "适用于继承全局默认值的条目。": "适用于继承全局默认值的条目。",
  "来源扫描": "来源扫描",
  "翻译": "翻译",
  "单项翻译": "单项翻译",
  "请填写有效的文件夹名称。": "请填写有效的文件夹名称。",
  "文件夹描述过长。": "文件夹描述过长。",
  "无效的文件夹结构。": "无效的文件夹结构。",
  "无效的文件夹条目。": "无效的文件夹条目。",
  "不能将文件夹移入自身或其子文件夹。": "不能将文件夹移入自身或其子文件夹。",
  "目标文件夹不存在。": "目标文件夹不存在。",
  "此处已有同名文件夹。": "此处已有同名文件夹。",
  "文件夹不存在。": "文件夹不存在。",
  "无效的文件夹开关。": "无效的文件夹开关。",
  "目标位置已改变。": "目标位置已改变。",
  "上一级已有同名文件夹，请先重命名。": "上一级已有同名文件夹，请先重命名。",
  "旧 Office 格式的权限不同。请选择统一的 Office 规则。": "旧 Office 格式的权限不同。请选择统一的 Office 规则。",
  "翻译任务队列已满，请稍后重试。": "翻译任务队列已满，请稍后重试。",
  "翻译任务已过期，请重试。": "翻译任务已过期，请重试。",
  "翻译任务：{p0} 项处理中 · {p1} 项排队 · 已完成 {p2}/{p3}": "翻译任务：{p0} 项处理中 · {p1} 项排队 · 已完成 {p2}/{p3}",
  "已去除翻译，恢复原文。": "已去除翻译，恢复原文。",
  "已加入翻译队列": "已加入翻译队列",
  "正在处理此项…": "正在处理此项…",
  "去除该项目标语言的翻译缓存并恢复原文": "去除该项目标语言的翻译缓存并恢复原文",
  "去除翻译 ": "去除翻译 ",
  "（会话模型不可用，跟随 DSH 当前默认模型）": "（会话模型不可用，跟随 DSH 当前默认模型）",
  " · 当前使用工作区规则": " · 当前使用工作区规则",
  " · 当前继承全局": " · 当前继承全局",
  " 个工具": " 个工具",
  " 条…": " 条…",
  " 规则": " 规则",
  "/home/用户名/项目": "/home/用户名/项目",
  "DSH 原生连接": "DSH 原生连接",
  "Skill 与 MCP": "Skill 与 MCP",
  "使用当前模型重新翻译并更新缓存": "使用当前模型重新翻译并更新缓存",
  "使用默认": "使用默认",
  "保存语言": "保存语言",
  "全局规则将应用到未单独设置的工作区。": "全局规则将应用到未单独设置的工作区。",
  "全局默认": "全局默认",
  "全局：": "全局：",
  "切换到该来源工作区后可设置。": "切换到该来源工作区后可设置。",
  "原生配置／未发现工具": "原生配置／未发现工具",
  "发现列表已刷新。": "发现列表已刷新。",
  "发现过程中的问题 (": "发现过程中的问题 (",
  "可用": "可用",
  "可选读取 CC Switch 共享 Skill 目录，以及 Codex、Claude、Cursor 配置。扫描只读取来源；新能力默认禁用，MCP 首次连接仍需批准。": "可选读取 CC Switch 共享 Skill 目录，以及 Codex、Claude、Cursor 配置。扫描只读取来源；新能力默认禁用，MCP 首次连接仍需批准。",
  "启用": "启用",
  "工作区绝对路径": "工作区绝对路径",
  "工作区：": "工作区：",
  "工具说明 (": "工具说明 (",
  "已保存，当前及后续 Agent 调用即时使用新规则。": "已保存，当前及后续 Agent 调用即时使用新规则。",
  "已处理 {p0} 条，{p1} 条已是目标语言 · {p2}": "已处理 {p0} 条，{p1} 条已是目标语言 · {p2}",
  "已批准的 MCP 默认启用": "已批准的 MCP 默认启用",
  "已是目标语言": "已是目标语言",
  "已禁用": "已禁用",
  "已连接": "已连接",
  "已连接／暂无工具": "已连接／暂无工具",
  "当前范围未发现 MCP。DSH 配置和工作区 .dsh/mcp.json 会自动发现；其他应用需打开上方扫描开关。": "当前范围未发现 MCP。DSH 配置和工作区 .dsh/mcp.json 会自动发现；其他应用需打开上方扫描开关。",
  "当前范围未发现 Skill。这里展示 DeepSeek 已注册的 Skill；其他应用需打开上方扫描开关。": "当前范围未发现 Skill。这里展示 DeepSeek 已注册的 Skill；其他应用需打开上方扫描开关。",
  "待批准": "待批准",
  "所属工作区：": "所属工作区：",
  "扫描其他应用的 Skill / MCP（全局）": "扫描其他应用的 Skill / MCP（全局）",
  "自动扫描 DSH 的 Skill 目录（全局）": "自动扫描 DSH 的 Skill 目录（全局）",
  "读取 DSH 用户目录和当前工作区的 .dsh/skills。": "读取 DSH 用户目录和当前工作区的 .dsh/skills。",
  "批准配置并启用连接": "批准配置并启用连接",
  "搜索名称、说明或来源路径": "搜索名称、说明或来源路径",
  "搜索能力": "搜索能力",
  "新发现的 Skill 默认启用": "新发现的 Skill 默认启用",
  "日本語": "日本語",
  "显示译文": "显示译文",
  "未连接": "未连接",
  "来源：": "来源：",
  "完整来源": "完整来源",
  "已注册来源": "已注册来源",
  "查看原文": "查看原文",
  "查看译文": "查看译文",
  "正在翻译 ": "正在翻译 ",
  "正在读取能力列表…": "正在读取能力列表…",
  "正在重新翻译 ": "正在重新翻译 ",
  "此配置已批准；修改源配置后需要重新批准。": "此配置已批准；修改源配置后需要重新批准。",
  "没有匹配的能力。": "没有匹配的能力。",
  "添加工作区": "添加工作区",
  "添加已有目录的工作区规则": "添加已有目录的工作区规则",
  "点击后使用当前界面所选模型翻译名称和说明，结果保存在本地缓存。同语默认保留原文，单项按钮可强制翻译。原始标识符和 Agent 调用保持不变。": "点击后使用当前界面所选模型翻译名称和说明，结果保存在本地缓存。同语默认保留原文，单项按钮可强制翻译。原始标识符和 Agent 调用保持不变。",
  "环境变量名称：": "环境变量名称：",
  "禁用": "禁用",
  "简体中文": "简体中文",
  "繁體中文": "繁體中文",
  "继承全局": "继承全局",
  "翻译当前列表": "翻译当前列表",
  "翻译成": "翻译成",
  "翻译模型：": "翻译模型：",
  "翻译目标语言已保存。": "翻译目标语言已保存。",
  "翻译目标语言未保存，请刷新后重试。": "翻译目标语言未保存，请刷新后重试。",
  "翻译说明": "翻译说明",
  "能力类型": "能力类型",
  "规则范围": "规则范围",
  "请先选择模型": "请先选择模型",
  "请求失败": "请求失败",
  "跟随界面语言": "跟随界面语言",
  "这些规则控制 Agent 的 Skill 加载和 MCP 调用；源文件不会被修改。设置已持久保存，服务重启后仍然有效。": "这些规则控制 Agent 的 Skill 加载和 MCP 调用；源文件不会被修改。设置已持久保存，服务重启后仍然有效。",
  "这里的全局与工作区规则仅作用于 DeepSeek Harness。默认只发现 DSH 自身的 Skill 和 MCP；其他应用来源可以单独开启。": "这里的全局与工作区规则仅作用于 DeepSeek Harness。默认只发现 DSH 自身的 Skill 和 MCP；其他应用来源可以单独开启。",
  "连接中": "连接中",
  "连接失败，请检查源配置或重新启用": "连接失败，请检查源配置或重新启用",
  "部分 Skill 目录尚未完成扫描，请重新发现。": "部分 Skill 目录尚未完成扫描，请重新发现。",
  "重新发现": "重新发现",
  "重新翻译": "重新翻译",
  "重新翻译 ": "重新翻译 ",
  "（跟随当前界面）": "（跟随当前界面）",
  "服务配置必须是对象。": "服务配置必须是对象。",
  "源配置中已禁用，请先在源配置中启用。": "源配置中已禁用，请先在源配置中启用。",
  "此版本仅支持 stdio 和 Streamable HTTP。": "此版本仅支持 stdio 和 Streamable HTTP。",
  "args 必须是字符串数组。": "args 必须是字符串数组。",
  "env 必须是字符串字典。": "env 必须是字符串字典。",
  "HTTP 服务地址无效。": "HTTP 服务地址无效。",
  "headers 必须是字符串字典。": "headers 必须是字符串字典。",
  "未发现 command 或 url。": "未发现 command 或 url。",
  "DSH 服务环境中缺少配置引用的环境变量。": "DSH 服务环境中缺少配置引用的环境变量。",
  "文件超过 2 MiB，已跳过。": "文件超过 2 MiB，已跳过。",
  "YAML 解析失败。": "YAML 解析失败。",
  "请求超过 64 KiB。": "请求超过 64 KiB。",
  "请求不是有效的 JSON 对象。": "请求不是有效的 JSON 对象。",
  "工作区必须是绝对路径。": "工作区必须是绝对路径。",
  "工作区目录不存在或不可访问。": "工作区目录不存在或不可访问。",
  "能力类型无效。": "能力类型无效。",
  "未发现此能力，请重新扫描。": "未发现此能力，请重新扫描。",
  "规则必须为启用、禁用或继承。": "规则必须为启用、禁用或继承。",
  "此 MCP 来源于另一工作区，仅能在来源工作区启用。": "此 MCP 来源于另一工作区，仅能在来源工作区启用。",
  "批准连接参数无效。": "批准连接参数无效。",
  "源配置已改变，请重新检查并批准。": "源配置已改变，请重新检查并批准。",
  "发现来源开关无效。": "发现来源开关无效。",
  "请选择工作区。": "请选择工作区。",
  "默认规则无效。": "默认规则无效。",
  "操作无效。": "操作无效。",
  "翻译服务尚未就绪。": "翻译服务尚未就绪。",
  "重新翻译参数无效。": "重新翻译参数无效。",
  "每次请选择 1–12 条说明。": "每次请选择 1–12 条说明。",
  "该能力已不在当前发现范围，请刷新后重试。": "该能力已不在当前发现范围，请刷新后重试。",
  "请求必须使用 application/json。": "请求必须使用 application/json。",
  "设置已在别处更新，请刷新后重试。": "设置已在别处更新，请刷新后重试。",
  "翻译目标语言无效，最多 160 字符。": "翻译目标语言无效，最多 160 字符。",
  "模型返回的翻译格式不完整，请重试。": "模型返回的翻译格式不完整，请重试。",
  "模型未执行强制翻译，请重试。": "模型未执行强制翻译，请重试。",
  "请先在 DeepSeek 界面选择可用的模型。": "请先在 DeepSeek 界面选择可用的模型。",
  "当前界面所选模型的服务尚未就绪。": "当前界面所选模型的服务尚未就绪。",
  "每次最多翻译 12 条能力说明。": "每次最多翻译 12 条能力说明。",
  "另一批翻译正在进行，请稍后重试。": "另一批翻译正在进行，请稍后重试。",
  "模型未完成翻译，请重试或减少翻译条数。": "模型未完成翻译，请重试或减少翻译条数。",
  "模型返回的翻译过长。": "模型返回的翻译过长。",
  "模型未返回有效的翻译 JSON，请重试。": "模型未返回有效的翻译 JSON，请重试。",
  "模型遗漏了部分翻译，请重试。": "模型遗漏了部分翻译，请重试。",
  "请使用受信任的 Harness 页面访问设置。": "请使用受信任的 Harness 页面访问设置。",
  "操作未完成，请刷新后重试。": "操作未完成，请刷新后重试。",
  "操作未完成，请重试。": "操作未完成，请重试。",
  "翻译已取消或超时，请重试。": "翻译已取消或超时，请重试。",
  "当前模型翻译失败，请检查 DeepSeek 的模型连接后重试。": "当前模型翻译失败，请检查 DeepSeek 的模型连接后重试。",
  "策略文件无法读取，Skill 和 MCP 已暂停。请恢复 policy.json 备份后重启服务。": "策略文件无法读取，Skill 和 MCP 已暂停。请恢复 policy.json 备份后重启服务。"
};
const en={
  "设置列表显示、默认启用规则、扫描来源与翻译。": "Configure the list, defaults, discovery sources and translations.",
  "Skill 与 MCP 设置": "Skill & MCP settings",
  "关闭": "Close",
  "完成": "Done",
  "设置分类": "Settings categories",
  "常规": "General",
  "列表显示": "List display",
  "记住列表展开状态": "Remember list expansion",
  "下次打开文件夹时": "When reopening folders",
  "关闭记忆后生效。": "Applies when remembering is off.",
  "全部展开": "Expand all",
  "全部收起": "Collapse all",
  "选择条目": "Choose an item",
  "已保存。": "Saved.",
  "顶层": "Top level",
  "管理 {p0}": "Manage {p0}",
  "启用文件夹 {p0}": "Enable folder {p0}",
  "新建文件夹": "New folder",
  "编辑文件夹": "Edit folder",
  "移动到…": "Move to…",
  "解散文件夹": "Dissolve folder",
  "全部": "All",
  "显示方式": "View",
  "文件夹": "Folders",
  "平铺卡片": "Cards",
  "新建子文件夹": "New subfolder",
  "继承全局开关": "Inherit global setting",
  "名称": "Name",
  "描述（选填）": "Description (optional)",
  "目标文件夹": "Destination",
  "其中的条目和子文件夹会移至上一级。": "Items and subfolders will move up one level.",
  "取消": "Cancel",
  "创建": "Create",
  "解散": "Dissolve",
  "保存": "Save",
  "已随文件夹「{p0}」停用": "Disabled by folder “{p0}”",
  "设置默认启用规则、扫描来源与翻译。": "Configure defaults, discovery sources and translations.",
  "设置": "Settings",
  "返回 Skill 与 MCP": "Back to Skills & MCP",
  "默认启用规则": "Default availability",
  "适用于继承全局默认值的条目。": "Applies to items that inherit global defaults.",
  "来源扫描": "Discovery sources",
  "翻译": "Translations",
  "单项翻译": "Individual translation",
  "请填写有效的文件夹名称。": "Enter a valid folder name.",
  "文件夹描述过长。": "The folder description is too long.",
  "无效的文件夹结构。": "Invalid folder hierarchy.",
  "无效的文件夹条目。": "Invalid library entry.",
  "不能将文件夹移入自身或其子文件夹。": "A folder cannot be moved into itself or one of its descendants.",
  "目标文件夹不存在。": "The destination folder no longer exists.",
  "此处已有同名文件夹。": "A folder with this name already exists here.",
  "文件夹不存在。": "Folder no longer exists.",
  "无效的文件夹开关。": "Invalid folder setting.",
  "目标位置已改变。": "The destination has changed.",
  "上一级已有同名文件夹，请先重命名。": "Rename the conflicting folder in the parent folder first.",
  "旧 Office 格式的权限不同。请选择统一的 Office 规则。": "The former Office formats have different permissions. Choose one rule for Office.",
  "翻译任务队列已满，请稍后重试。": "The translation queue is full. Try again later.",
  "翻译任务已过期，请重试。": "The translation task has expired. Retry.",
  "翻译任务：{p0} 项处理中 · {p1} 项排队 · 已完成 {p2}/{p3}": "Translation tasks: {p0} processing · {p1} queued · {p2}/{p3} done",
  "已去除翻译，恢复原文。": "Translation removed; original text restored.",
  "已加入翻译队列": "Queued for translation",
  "正在处理此项…": "Processing this item…",
  "去除该项目标语言的翻译缓存并恢复原文": "Remove this item’s cached translation for the target language and restore the original text",
  "去除翻译 ": "Remove translation ",
  "（会话模型不可用，跟随 DSH 当前默认模型）": " (session model unavailable; using the current DSH default)",
  " · 当前使用工作区规则": " · Using workspace rules",
  " · 当前继承全局": " · Inheriting global rules",
  " 个工具": " tools",
  " 条…": " entries…",
  " 规则": " rule",
  "/home/用户名/项目": "/home/user/project",
  "DSH 原生连接": "DSH native connection",
  "Skill 与 MCP": "Skills & MCP",
  "使用当前模型重新翻译并更新缓存": "Regenerate with the current model and update the cache",
  "使用默认": "Use default",
  "保存语言": "Save language",
  "全局规则将应用到未单独设置的工作区。": "Global rules apply to workspaces without an override.",
  "全局默认": "Global default",
  "全局：": "Global: ",
  "切换到该来源工作区后可设置。": "Switch to the source workspace to configure it.",
  "原生配置／未发现工具": "Native configuration / no tools discovered",
  "发现列表已刷新。": "Discovery list refreshed.",
  "发现过程中的问题 (": "Discovery issues (",
  "可用": "Available",
  "可选读取 CC Switch 共享 Skill 目录，以及 Codex、Claude、Cursor 配置。扫描只读取来源；新能力默认禁用，MCP 首次连接仍需批准。": "Optionally read shared CC Switch Skills and Codex, Claude, and Cursor configuration. Scanning only reads sources; new capabilities default to disabled, and the first MCP connection requires approval.",
  "启用": "Enable",
  "工作区绝对路径": "Absolute workspace path",
  "工作区：": "Workspace: ",
  "工具说明 (": "Tool descriptions (",
  "已保存，当前及后续 Agent 调用即时使用新规则。": "Saved. Current and subsequent Agent calls use the new rules immediately.",
  "已处理 {p0} 条，{p1} 条已是目标语言 · {p2}": "Processed {p0} entries; {p1} already in the target language · {p2}",
  "已批准的 MCP 默认启用": "Enable approved MCP by default",
  "已是目标语言": "Already in the target language",
  "已禁用": "Disabled",
  "已连接": "Connected",
  "已连接／暂无工具": "Connected / no tools",
  "当前范围未发现 MCP。DSH 配置和工作区 .dsh/mcp.json 会自动发现；其他应用需打开上方扫描开关。": "No MCP discovered in this scope. DSH configuration and workspace .dsh/mcp.json are discovered automatically; enable the scan option for other applications.",
  "当前范围未发现 Skill。这里展示 DeepSeek 已注册的 Skill；其他应用需打开上方扫描开关。": "No Skills discovered in this scope. This list shows Skills registered with DeepSeek; enable the scan option for other applications.",
  "待批准": "Approval needed",
  "所属工作区：": "Workspace: ",
  "扫描其他应用的 Skill / MCP（全局）": "Scan other applications' Skills / MCP (global)",
  "自动扫描 DSH 的 Skill 目录（全局）": "Automatically scan DSH Skill directories (global)",
  "读取 DSH 用户目录和当前工作区的 .dsh/skills。": "Read the DSH user Skill directory and .dsh/skills in the current workspace.",
  "批准配置并启用连接": "Approve configuration and enable connection",
  "搜索名称、说明或来源路径": "Search names, descriptions, or source paths",
  "搜索能力": "Search capabilities",
  "新发现的 Skill 默认启用": "Enable newly discovered Skills by default",
  "日本語": "Japanese",
  "显示译文": "Show translations",
  "未连接": "Disconnected",
  "来源：": "Source: ",
  "完整来源": "Full source",
  "已注册来源": "Registered source",
  "查看原文": "Show original",
  "查看译文": "Show translation",
  "正在翻译 ": "Translating ",
  "正在读取能力列表…": "Loading capabilities…",
  "正在重新翻译 ": "Retranslating ",
  "此配置已批准；修改源配置后需要重新批准。": "Approved. Changes to the source configuration require approval again.",
  "没有匹配的能力。": "No matching capabilities.",
  "添加工作区": "Add workspace",
  "添加已有目录的工作区规则": "Add rules for an existing workspace folder",
  "点击后使用当前界面所选模型翻译名称和说明，结果保存在本地缓存。同语默认保留原文，单项按钮可强制翻译。原始标识符和 Agent 调用保持不变。": "Translate names and descriptions with the selected model and cache results locally. Text already in the target language stays unchanged unless translated individually. Identifiers and Agent calls remain unchanged.",
  "环境变量名称：": "Environment variable names: ",
  "禁用": "Disable",
  "简体中文": "Simplified Chinese",
  "繁體中文": "Traditional Chinese",
  "继承全局": "Inherit global",
  "翻译当前列表": "Translate this list",
  "翻译成": "Translate into",
  "翻译模型：": "Translation model: ",
  "翻译目标语言已保存。": "Translation target saved.",
  "翻译目标语言未保存，请刷新后重试。": "Translation target was not saved. Refresh and try again.",
  "翻译说明": "Translate description",
  "能力类型": "Capability type",
  "规则范围": "Rule scope",
  "请先选择模型": "Select a model first",
  "请求失败": "Request failed",
  "跟随界面语言": "Follow interface language",
  "这些规则控制 Agent 的 Skill 加载和 MCP 调用；源文件不会被修改。设置已持久保存，服务重启后仍然有效。": "These rules control Agent Skill loading and MCP calls without changing source files. Settings persist across service restarts.",
  "这里的全局与工作区规则仅作用于 DeepSeek Harness。默认只发现 DSH 自身的 Skill 和 MCP；其他应用来源可以单独开启。": "Global and workspace rules apply to DeepSeek Harness. DSH's own Skills and MCP are discovered by default; other application sources are optional.",
  "连接中": "Connecting",
  "连接失败，请检查源配置或重新启用": "Connection failed; check the configuration or enable it again",
  "部分 Skill 目录尚未完成扫描，请重新发现。": "Some Skill folders have not finished scanning. Discover again.",
  "重新发现": "Discover again",
  "重新翻译": "Retranslate",
  "重新翻译 ": "Retranslate ",
  "（跟随当前界面）": " (current interface selection)",
  "服务配置必须是对象。": "Server configuration must be an object.",
  "源配置中已禁用，请先在源配置中启用。": "Disabled in the source configuration. Enable it there first.",
  "此版本仅支持 stdio 和 Streamable HTTP。": "This version supports stdio and Streamable HTTP only.",
  "args 必须是字符串数组。": "args must be a string array.",
  "env 必须是字符串字典。": "env must be a string dictionary.",
  "HTTP 服务地址无效。": "Invalid HTTP server URL.",
  "headers 必须是字符串字典。": "headers must be a string dictionary.",
  "未发现 command 或 url。": "No command or URL found.",
  "DSH 服务环境中缺少配置引用的环境变量。": "A referenced environment variable is missing from the DSH service environment.",
  "文件超过 2 MiB，已跳过。": "File exceeds 2 MiB and was skipped.",
  "YAML 解析失败。": "Could not parse YAML.",
  "请求超过 64 KiB。": "Request exceeds 64 KiB.",
  "请求不是有效的 JSON 对象。": "Request is not a valid JSON object.",
  "工作区必须是绝对路径。": "Workspace must be an absolute path.",
  "工作区目录不存在或不可访问。": "Workspace folder is missing or inaccessible.",
  "能力类型无效。": "Invalid capability type.",
  "未发现此能力，请重新扫描。": "Capability was not discovered. Scan again.",
  "规则必须为启用、禁用或继承。": "Rule must be enabled, disabled, or inherited.",
  "此 MCP 来源于另一工作区，仅能在来源工作区启用。": "This MCP belongs to another workspace and can only be enabled there.",
  "批准连接参数无效。": "Invalid connection approval parameters.",
  "源配置已改变，请重新检查并批准。": "Source configuration changed. Review and approve it again.",
  "发现来源开关无效。": "Invalid discovery source option.",
  "请选择工作区。": "Choose a workspace.",
  "默认规则无效。": "Invalid default rule.",
  "操作无效。": "Invalid operation.",
  "翻译服务尚未就绪。": "Translation service is not ready.",
  "重新翻译参数无效。": "Invalid retranslation parameter.",
  "每次请选择 1–12 条说明。": "Select 1–12 descriptions per request.",
  "该能力已不在当前发现范围，请刷新后重试。": "Capability is no longer in this discovery scope. Refresh and try again.",
  "请求必须使用 application/json。": "Requests must use application/json.",
  "设置已在别处更新，请刷新后重试。": "Settings changed elsewhere. Refresh and try again.",
  "翻译目标语言无效，最多 160 字符。": "Invalid translation target; use at most 160 characters.",
  "模型返回的翻译格式不完整，请重试。": "Model returned an incomplete translation. Retry.",
  "模型未执行强制翻译，请重试。": "Model did not perform the forced translation. Retry.",
  "请先在 DeepSeek 界面选择可用的模型。": "Select an available model in the DeepSeek interface first.",
  "当前界面所选模型的服务尚未就绪。": "The selected model's service is not ready.",
  "每次最多翻译 12 条能力说明。": "Translate at most 12 capability descriptions per request.",
  "另一批翻译正在进行，请稍后重试。": "Another translation batch is in progress. Try again later.",
  "模型未完成翻译，请重试或减少翻译条数。": "Model did not finish translating. Retry or reduce the batch size.",
  "模型返回的翻译过长。": "Model translation response is too long.",
  "模型未返回有效的翻译 JSON，请重试。": "Model did not return valid translation JSON. Retry.",
  "模型遗漏了部分翻译，请重试。": "Model omitted some translations. Retry.",
  "请使用受信任的 Harness 页面访问设置。": "Open settings from a trusted Harness page.",
  "操作未完成，请刷新后重试。": "Operation did not complete. Refresh and retry.",
  "操作未完成，请重试。": "Operation did not complete. Retry.",
  "翻译已取消或超时，请重试。": "Translation was cancelled or timed out. Retry.",
  "当前模型翻译失败，请检查 DeepSeek 的模型连接后重试。": "Translation failed. Check the DeepSeek model connection and retry.",
  "策略文件无法读取，Skill 和 MCP 已暂停。请恢复 policy.json 备份后重启服务。": "Policy file is unreadable; Skills and MCP are paused. Restore the policy.json backup and restart."
};
let nativeTranslate = null, nativeLocale = null;
function tr(key, params) { return nativeTranslate ? nativeTranslate(key, params) : params ? key.replace(/\{(\w+)\}/g, (match, name) => name in params ? String(params[name]) : match) : key; }
function localeId() { const id = nativeLocale?.getSnapshot().active ?? 'zh'; try { return new Intl.Locale(id === 'zh' ? 'zh-CN' : id === 'pt' ? 'pt-BR' : id).toString(); } catch { return 'en'; } }
const escapePattern = value => [...value].map(c => c === String.fromCharCode(92) || '^$.*+?()[]{}|'.includes(c) ? String.fromCharCode(92) + c : c).join('');
const messagePatterns = Object.entries(zh).flatMap(([key, value]) => [value, en[key]].filter(text => text && /\{p\d+\}/.test(text)).map(text => ({key, names: [...text.matchAll(/\{(p\d+)\}/g)].map(match => match[1]), pattern: new RegExp('^' + text.split(/\{p\d+\}/).map(escapePattern).join('(.*?)') + '$', 's')})));
function messageText(value) {
  if (!value) return '';
  if (value.localized) return tr(value.localized.key, value.localized.params);
  const text = typeof value === 'string' ? value : value.message ?? String(value);
  if (Object.hasOwn(zh, text)) return tr(text);
  const reverse = Object.keys(en).find(key => en[key] === text); if (reverse) return tr(reverse);
  const prefix = text.match(/^(?:Error: |[A-Z_]+: )/)?.[0] ?? '', body = text.slice(prefix.length);
  if (Object.hasOwn(zh, body)) return prefix + tr(body);
  for (const row of messagePatterns) { const match = row.pattern.exec(body); if (match) return prefix + tr(row.key, Object.fromEntries(row.names.map((name, i) => [name, match[i + 1]]))); }
  return text;
}
function installLocale(ctx) {
  const release = ctx.locale.register(NS, { zh, en }), bound = ctx.locale.bind(NS);
  nativeTranslate = bound; nativeLocale = ctx.locale;
  return () => { if (nativeTranslate === bound) { nativeTranslate = null; nativeLocale = null; } release(); };
}
/* i18n:end */
    const BASE = '/workspace-capabilities/v1';
    const css = `
.wc-page{box-sizing:border-box;width:100%;min-width:0;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:14px;padding:6px 0;font-size:13px;line-height:1.6}
.wc-page *{box-sizing:border-box}.wc-page h2{font-size:18px;margin:0}.wc-page p{margin:0}.wc-muted{color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
.wc-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-width:0}.wc-row>.wc-grow{flex:1;min-width:0}
.wc-scope-controls,.wc-language-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end}
.wc-field,.wc-scope-field{display:flex;flex-direction:column;gap:6px;min-width:0}.wc-input{width:100%;min-width:0}.wc-language-input{box-sizing:border-box;height:36px}.wc-language-input input{min-width:0;box-sizing:border-box}
.wc-scope-menu{width:100%;min-width:0}
.wc-page :is(.wc-scope-trigger,.wc-rule-trigger){width:100%;min-width:0;justify-content:space-between;gap:8px;text-align:left}
.wc-scope-name,.wc-rule-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
:is(.wc-scope-trigger,.wc-rule-trigger)>svg{flex:none}
.wc-scope-option{display:flex;flex-direction:column;gap:3px;min-width:0;max-width:100%}.wc-scope-path{color:var(--dsw-alias-label-caption);font-size:11px;line-height:15px;font-weight:400;white-space:normal;overflow-wrap:anywhere}.wc-scope-option>span{white-space:normal;overflow-wrap:anywhere}
.wc-card{border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);padding:13px;display:flex;flex-direction:column;gap:9px;min-width:0}
.wc-name{font-size:14px;font-weight:600;overflow-wrap:anywhere;min-width:0;flex:1}.wc-badge{font-size:11px;border-radius:var(--dsw-radius-md);padding:2px 8px;background:var(--dsw-alias-interactive-bg-hover);white-space:nowrap}.wc-on,.wc-success{color:var(--dsw-alias-state-success-primary)}.wc-off{color:var(--dsw-alias-label-secondary)}
.wc-error{color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;overflow-wrap:anywhere}.wc-success,.wc-description{font-size:12px}.wc-description{overflow-wrap:anywhere}.wc-source{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.wc-translated{white-space:pre-wrap;overflow-wrap:anywhere}.wc-translated-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}.wc-tools{display:flex;flex-direction:column;gap:10px}.wc-tool{display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--dsw-alias-border-l2);padding-top:9px;min-width:0}.wc-progress{font-size:12px;color:var(--dsw-alias-state-business-primary);overflow-wrap:anywhere}
.wc-item-footer{display:flex;align-items:start;justify-content:flex-end;gap:8px;min-width:0}.wc-item-path{flex:1;min-width:0}.wc-item-path p{margin-top:4px}.wc-translation-actions{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:none;min-width:0}.wc-translation-actions button{flex:none}
.wc-entry-heading{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}.wc-source-hint{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-caption);font-size:11px;font-weight:400;line-height:1.4}
.wc-translation-actions :is(.wc-translate-icon,.wc-clear-translation-icon){width:28px;padding:0}
.wc-workspace-add{display:flex;flex-direction:column;gap:6px;min-width:0}
.wc-list{display:flex;flex-direction:column;gap:10px}.wc-rule{width:124px;flex:none;min-width:0}.wc-count{font-size:12px}.wc-page details summary{cursor:pointer}
.wc-toggle{display:flex;align-items:center;gap:8px;min-width:0}.wc-toggle>button{flex:none}.wc-toggle>span{min-width:0;overflow-wrap:anywhere}
@container(max-width:420px){.wc-rule{width:100%}.wc-card{padding:11px}}
.wc-page{container-type:inline-size}
.wc-section,.wc-preferences section{display:flex;flex-direction:column;gap:12px;min-width:0}
.wc-settings-link,.wc-library-bar,.wc-flat-head,.wc-dialog-actions{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wc-library-bar{flex-wrap:wrap}.wc-preferences h3{font-size:14px;margin:0}.wc-preferences section{gap:6px}
.wc-preferences .wc-toggle{justify-content:space-between}.wc-preferences .wc-toggle>button{order:1}.wc-defaults>.wc-toggle+.wc-toggle{padding-top:9px;border-top:1px solid var(--dsw-alias-border-l2)}
.wc-translation-picker{padding-top:8px;align-items:end}
.wc-modes{display:inline-flex;gap:2px;background:var(--dsw-alias-interactive-bg-hover);padding:2px;border-radius:var(--dsw-radius-md)}.wc-modes button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-2);box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2)}
.wc-library-list{min-height:54px;min-width:0;padding-bottom:8px}.wc-branch+.wc-branch{margin-top:3px}.wc-library-row{display:flex;align-items:center;min-width:0;gap:5px;padding:2px 4px;border-radius:var(--dsw-radius-md)}
.wc-library-row:hover,.wc-library-row:focus-within{background:var(--dsw-alias-interactive-bg-hover)}.wc-lead{flex:1;min-width:0;display:flex;align-items:center;gap:7px;background:none;border:0;color:inherit;font:inherit;text-align:start;cursor:pointer;padding:5px 0}
.wc-lead>svg,.wc-chevron{flex:none;color:var(--dsw-alias-label-secondary)}.wc-chevron{display:inline-flex;transform:rotate(-90deg)}.wc-chevron[data-open=true]{transform:none}
.wc-lead-text{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;line-height:1.45}.wc-lead-text small:not(.wc-source-hint),.wc-flat-head{font-size:12px;color:var(--dsw-alias-label-secondary)}.wc-library-row[data-node^="folder:"] .wc-lead-text>span{font-weight:600}
.wc-children{margin-inline-start:10px;padding-inline-start:10px;border-inline-start:1px solid var(--dsw-alias-border-l2)}.wc-children:empty{display:none}.wc-branch>.wc-card{margin:4px 0 8px 16px}
.wc-more{flex:none}.wc-flat+.wc-flat{margin-top:12px}.wc-flat-head{padding:0 4px}
.wc-library-list [data-drop=before]{box-shadow:inset 0 2px var(--dsw-alias-state-business-primary)}.wc-library-list [data-drop=after]{box-shadow:inset 0 -2px var(--dsw-alias-state-business-primary)}
.wc-page [data-drop=inside]{outline:1px dashed var(--dsw-alias-state-business-primary);outline-offset:-1px}
.wc-folder-menu,.wc-folder-dialog{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2,Canvas);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);font:inherit}
.wc-folder-menu{position:fixed;inset:auto;margin:0;padding:4px;box-shadow:0 6px 24px #0003}.wc-folder-menu:popover-open{display:grid}.wc-folder-menu button{justify-content:flex-start}
.wc-folder-dialog{margin:auto;width:min(360px,calc(100% - 24px));max-height:90dvh;padding:18px}.wc-folder-dialog::backdrop{background:#0005}
.wc-folder-dialog form,.wc-folder-dialog label{display:grid;gap:7px}.wc-folder-dialog form{gap:12px}.wc-dialog-actions{justify-content:flex-end}
/* The host Modal portals this panel outside the settings page. */
.wc-preferences-dialog[role="dialog"]{width:680px;max-width:100%;height:620px;max-height:100%;min-height:0;overflow:hidden}
.wc-preferences-content{display:flex;flex-direction:column;flex:1;gap:14px;min-width:0;min-height:0;overflow:hidden}
.wc-preferences-content>:has(>.wc-preferences){flex:1;min-height:0;gap:12px;overflow:hidden}
.wc-preferences{display:flex;flex-direction:column;gap:16px;min-height:0;overflow:auto;font-size:13px;line-height:1.6}
.wc-preferences :is(h3,p){margin:0}.wc-preferences section{flex:none}.wc-preferences summary{cursor:pointer}
.wc-preferences-footer{display:flex;justify-content:flex-end}
.wc-start-setting{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid var(--dsw-alias-border-l2);padding-top:9px}
.wc-start-setting small{display:block}
.wc-preferences select,.wc-folder-dialog :is(textarea,select){width:100%;min-width:0;padding:7px 9px;color:inherit;font:inherit;background:var(--dsw-alias-bg-layer-2,Canvas);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md)}.wc-folder-dialog textarea{resize:vertical}

`;
    const statusLabels = { get connected(){return tr("已连接");}, get 'connected-no-tools'(){return tr("已连接／暂无工具");}, get connecting(){return tr("连接中");}, get error(){return tr("连接失败，请检查源配置或重新启用");}, get disconnected(){return tr("未连接");}, get native(){return tr("DSH 原生连接");}, get configured(){return tr("原生配置／未发现工具");} };
    async function request(path, value, signal) {
      const response = await fetch(BASE + path, { credentials: 'same-origin', cache: 'no-store', signal, ...(value === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || tr("请求失败")); return data;
    }
    // Keep native menu rendering/keyboard behavior; pin its portal to this exact button.
    // Numeric viewport coordinates also work when browser CSS anchors are unavailable.
    let floatingMenuSequence=0;
    function AnchoredMenu(props){
      const identity=React.useRef(null),close=React.useRef(props.onClose);close.current=props.onClose;
      if(identity.current===null)identity.current='wc-floating-menu-'+(++floatingMenuSequence);
      const className=identity.current;
      React.useLayoutEffect(()=>{
        if(!props.open)return;
        const list=document.querySelector('.'+className),anchor=props.anchorRef?.current;
        if(!list||!anchor)return;
        let frame,previousBox='';
        const position=()=>{
          if(!anchor.isConnected||!anchor.getClientRects().length){close.current();return;}
          const box=anchor.getBoundingClientRect(),margin=12,gap=4,width=window.innerWidth,height=window.innerHeight;previousBox=[box.x,box.y,box.width,box.height].join(',');
          Object.assign(list.style,{positionAnchor:'auto',positionTryFallbacks:'none',top:'12px',left:'12px',right:'auto',bottom:'auto',margin:'0'});
          if(props.minWidthFromAnchor)list.style.minWidth=Math.min(box.width,width-2*margin)+'px';
          const viewport=list.querySelector(':scope > [role="presentation"]'),natural=list.offsetHeight+Math.max(0,(viewport?.scrollHeight??0)-(viewport?.clientHeight??0));
          const below=Math.max(0,height-margin-box.bottom-gap),above=Math.max(0,box.top-gap-margin),useBelow=natural<=below||below>=above;
          const room=useBelow?below:above;list.style.maxHeight=room+'px';
          const bounds=list.getBoundingClientRect(),x=props.align==='end'?box.right-bounds.width:box.left;
          list.style.left=Math.max(margin,Math.min(x,width-margin-bounds.width))+'px';
          list.style.top=Math.max(margin,useBelow?box.bottom+gap:box.top-gap-bounds.height)+'px';
          list.dataset.menuOwner=anchor.getAttribute('aria-label')??'';
        };
        const scrolled=event=>{if(event.target instanceof Element&&event.target.closest('[role="menu"]'))return;const box=anchor.getBoundingClientRect();if([box.x,box.y,box.width,box.height].join(',')!==previousBox)close.current();};
        const resized=()=>close.current();position();
        const observer=new ResizeObserver(position);observer.observe(anchor);observer.observe(list);
        const track=()=>{if(!anchor.isConnected){close.current();return;}const box=anchor.getBoundingClientRect();if([box.x,box.y,box.width,box.height].join(',')!==previousBox)position();frame=requestAnimationFrame(track);};frame=requestAnimationFrame(track);
        document.addEventListener('scroll',scrolled,true);window.addEventListener('resize',resized);window.visualViewport?.addEventListener('resize',resized);
        return()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('scroll',scrolled,true);window.removeEventListener('resize',resized);window.visualViewport?.removeEventListener('resize',resized);};
      },[props.open,props.anchorRef,props.minWidthFromAnchor,props.align,className]);
      return h(Menu,{...props,anchorRef:undefined,listClassName:[props.listClassName,className].filter(Boolean).join(' ')});
    }
    function Toggle({label,checked,disabled,onChange}) {
      return h('div',{className:'wc-toggle'},h(Switch,{label,checked,disabled,onChange}),h('span',null,label));
    }
    function RuleSelect({label,value,options,disabled,onChange}) {
      const [open,setOpen]=React.useState(false),anchorRef=React.useRef(null);
      React.useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
      return h(AnchoredMenu,{anchorRef,open:open&&!disabled,items:options,selectedId:value,portal:true,minWidthFromAnchor:true,className:'wc-rule',onClose:()=>setOpen(false),onSelect:id=>{setOpen(false);onChange(id);},anchor:h(Button,{ref:anchorRef,variant:'outline',className:'wc-rule-trigger',disabled,'aria-label':label,'aria-haspopup':'menu','aria-expanded':open&&!disabled,onClick:()=>setOpen(current=>!current)},h('span',{className:'wc-rule-label'},options.find(item=>item.id===value)?.label),h(IconChevronDownOutlineRegular,{size:14,'aria-hidden':true}))});
    }
    function ScopeSelect({value,workspaces,disabled,onChange}) {
      const [open,setOpen]=React.useState(false),anchorRef=React.useRef(null);
      React.useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
      const current=workspaces.find(item=>item.path===value);
      const items=[{id:'global',label:tr("全局默认")},...workspaces.map(item=>({id:'workspace:'+item.path,label:h('span',{className:'wc-scope-option'},h('span',null,item.title),h('small',{className:'wc-scope-path'},item.path))}))];
      return h(AnchoredMenu,{anchorRef,open:open&&!disabled,items,selectedId:value?'workspace:'+value:'global',portal:true,minWidthFromAnchor:true,className:'wc-scope-menu',onClose:()=>setOpen(false),onSelect:id=>{setOpen(false);onChange(id==='global'?'':id.slice(10));},
        anchor:h(Button,{ref:anchorRef,variant:'outline',className:'wc-native-control wc-scope-trigger','aria-label':tr("规则范围"),'aria-haspopup':'menu','aria-expanded':open&&!disabled,disabled,onClick:()=>setOpen(current=>!current)},h('span',{className:'wc-scope-name'},value?(current?.title??value.split('/').filter(Boolean).at(-1)):tr("全局默认")),h(IconChevronDownOutlineRegular,{size:14,'aria-hidden':true}))});
    }
    async function translationTask(value, signal) {
      let id;
      try {
        const created = await request('/translation/tasks', value, signal); id = created.id;
        for (;;) {
          signal.throwIfAborted();
          const state = await request('/translation/tasks?id=' + encodeURIComponent(id), undefined, signal);
          if (state.status === 'done') return state.result;
          await new Promise((resolve, reject) => {
            const aborted = () => { clearTimeout(timer); reject(signal.reason); };
            const timer = setTimeout(() => { signal.removeEventListener('abort', aborted); resolve(); }, 350);
            signal.addEventListener('abort', aborted, { once: true }); if (signal.aborted) aborted();
          });
        }
      } catch (error) {
        throw error;
      } finally {
        if (id) fetch(BASE + '/translation/cancel', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => {});
      }
    }
    const treeStorageKey = 'capabilityDesk.libraryExpansion';
    const newTree = (expanded = true) => ({expanded, exceptions: [], detail: ''});
    function readTreeSettings() {
      let stored;
      try { stored = JSON.parse(localStorage.getItem(treeStorageKey)); } catch {}
      const remember = stored?.remember === true, startExpanded = stored?.startExpanded === true;
      const saved = remember && stored?.tree;
      const tree = saved && typeof saved.expanded === 'boolean' && Array.isArray(saved.exceptions)
        ? {expanded:saved.expanded, exceptions:saved.exceptions.filter(id => typeof id === 'string' && id.startsWith('folder:')),
            detail:typeof saved.detail === 'string' ? saved.detail : ''}
        : newTree(startExpanded);
      return {remember, startExpanded, tree};
    }
    function useLibraryExpansion() {
      const [state, setState] = React.useState(readTreeSettings);
      const current = React.useRef(state);
      function adopt(next) { current.current = next; setState(next); }
      function change(patch) {
        const next = {...current.current, ...patch};
        adopt(next);
        if (!next.remember && patch.tree) return;
        const {remember, startExpanded, tree} = next;
        try { localStorage.setItem(treeStorageKey, JSON.stringify({remember, startExpanded, tree:remember ? tree : undefined})); } catch {}
      }
      React.useEffect(() => {
        function sync(event) {
          if (event.key !== treeStorageKey && event.key !== null) return;
          const next = readTreeSettings();
          adopt(next.remember ? next : {...next, tree:current.current.tree});
        }
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
      }, []);
      return {...state, change, changeTree:modify => change({tree:modify(current.current.tree)})};
    }
    function Library({view, workspace, tab, setTab, search, setSearch, entries, mode, setMode, renderItem, action, busy, panelId, tabId, error, expansion}) {
      const [searchTree, setSearchTree] = React.useState(() => newTree());
      const [menu, setMenu] = React.useState(null), [edit, setEdit] = React.useState(null), [drop, setDrop] = React.useState(null);
      const menuRef=React.useRef(null), dialogRef=React.useRef(null), dragging=React.useRef(''), hover=React.useRef({}), opener=React.useRef(null);
      const folders=new Map(), groups=new Map(), parents=new Map();
      function add(parent,id) {
        if (!groups.has(parent)) groups.set(parent,[]);
        groups.get(parent).push(id); parents.set(id,parent);
      }
      for (const node of view.library ?? []) {
        if (node.id.startsWith('folder:')) folders.set(node.id,node);
        add(node.parent,node.id);
      }
      const leaves=new Map(entries.map(entry=>[entry.id,entry]));
      for (const id of leaves.keys()) if (!parents.has(id)) add('',id);
      function path(id) {
        const chain=[];
        for (let p=parents.get(id); p; p=parents.get(p)) chain.unshift(p);
        return chain;
      }
      const crumbs=ids=>ids.map(id=>folders.get(id).name).join(' › ')||tr("顶层");
      const query=search.trim().toLowerCase();
      React.useEffect(() => { setSearchTree(newTree()); }, [query]);
      const tree = query ? searchTree : expansion.tree;
      const changeTree = query ? setSearchTree : expansion.changeTree;
      const exceptions = new Set(tree.exceptions);
      const folderOpen = id => tree.expanded !== exceptions.has(id);
      function showFolder(id, open) {
        if (!id || folderOpen(id) === open) return;
        changeTree(previous => {
          const next = new Set(previous.exceptions);
          if (open === previous.expanded) next.delete(id); else next.add(id);
          return {...previous, exceptions:[...next]};
        });
      }
      const visible=new Set(), flat=[];
      function visit(id,ancestorsMatch) {
        const folder=folders.get(id);
        if (!folder) {
          const row=leaves.get(id);
          if (!row || (tab!=='all' && row.kind!==tab) || (!ancestorsMatch && !row.match)) return;
          visible.add(id);flat.push(row);return;
        }
        const match=ancestorsMatch || (query && [folder.name,folder.description].some(s=>s.toLowerCase().includes(query)));
        for (const child of groups.get(id)??[]) visit(child,match);
        if ((groups.get(id)??[]).some(key=>visible.has(key)) || (tab==='all' && (!query||match))) visible.add(id);
      }
      for (const id of groups.get('')??[]) visit(id,false);
      const control=(label,onClick,props={})=>h(Button,{type:'button',variant:'ghost',disabled:busy,onClick,...props},label);
      const folderOn=id=>view.folderRules?.[id]??view.globalFolderRules?.[id]??true;
      const cancelHover=()=>{clearTimeout(hover.current.timer);hover.current={};};
      React.useEffect(()=>cancelHover,[]);
      React.useEffect(()=>{setEdit(null);setMenu(null);setDrop(null);cancelHover();},[workspace]);
      React.useLayoutEffect(()=>{
        if(!menu)return;
        const el=menuRef.current;
        el.showPopover();
        const box=el.getBoundingClientRect();
        el.style.left=Math.max(4,Math.min(menu.x,window.innerWidth-box.width-4))+'px';
        el.style.top=Math.max(4,Math.min(menu.y,window.innerHeight-box.height-4))+'px';
        el.querySelector('button')?.focus({preventScroll:true});
        const dismiss=()=>setMenu(null);
        const away=e=>{if(!el.contains(e.target))dismiss();};
        document.addEventListener('pointerdown',away,true);window.addEventListener('resize',dismiss);
        return ()=>{document.removeEventListener('pointerdown',away,true);window.removeEventListener('resize',dismiss);};
      },[menu]);
      const editing=!!edit;
      React.useLayoutEffect(()=>{if(editing)dialogRef.current?.showModal();},[editing]);
      function openMenu(e,id='') {
        e.preventDefault();e.stopPropagation();opener.current=e.currentTarget;
        const box=e.currentTarget.getBoundingClientRect();
        setMenu({id,x:e.type==='contextmenu'?e.clientX:box.left,y:e.type==='contextmenu'?e.clientY:box.bottom});
      }
      function editor(operation,id='') {
        const folder=folders.get(id), parent=operation==='create'?(folder?id:parents.get(id)||''):parents.get(id)||'';
        setMenu(null);setEdit({operation,id,parent,name:operation==='edit'?folder.name:'',description:operation==='edit'?folder.description:''});
      }
      async function submit(e) {
        e.preventDefault();
        if (await action({action:'library',...edit})) {
          if(edit.operation==='create'){setMode('tree');setTab('all');setSearch('');}
          showFolder(edit.parent, true);setEdit(null);
        }
      }
      function dropAt(e,id) {
        const rect=e.currentTarget.getBoundingClientRect(),portion=(e.clientY-rect.top)/Math.max(1,rect.height);
        if(!id || (folders.has(id) && portion>.22 && portion<.78))return {parent:id,place:'inside',target:id};
        return {parent:parents.get(id)||'',anchor:id,after:portion>=.5,place:portion>=.5?'after':'before',target:id};
      }
      function valid(id,d) {return id && id!==d.target && ![d.parent,...path(d.parent)].includes(id);}
      function dragProps(id) {
        return {
          draggable:!!id&&!busy,'data-drop':drop?.target===id?drop.place:undefined,
          onDragStart:e=>{
            if(!id)return;
            e.stopPropagation();dragging.current=id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);
          },
          onDragOver:e=>{
            if(!dragging.current)return;
            e.stopPropagation();const d=dropAt(e,id);
            if(!valid(dragging.current,d)){setDrop(null);cancelHover();return;}
            e.preventDefault();e.dataTransfer.dropEffect='move';setDrop(old=>old?.target===id&&old.place===d.place?old:d);
            if(d.place==='inside'&&id&&!folderOpen(id)) {
              if(hover.current.id!==id){cancelHover();hover.current={id,timer:setTimeout(()=>showFolder(id,true),550)};}
            }else cancelHover();
          },
          onDragLeave:e=>{if(!e.currentTarget.contains(e.relatedTarget instanceof Node?e.relatedTarget:null)){cancelHover();setDrop(old=>old?.target===id?null:old);}},
          onDrop:async e=>{
            if(!dragging.current)return;
            e.preventDefault();e.stopPropagation();const d=dropAt(e,id),source=dragging.current;
            dragging.current='';setDrop(null);cancelHover();
            if(valid(source,d) && await action({action:'library',operation:'move',id:source,parent:d.parent,anchor:d.anchor,after:d.after})){
              showFolder(d.parent,true);
            }
          },
          onDragEnd:()=>{dragging.current='';cancelHover();setDrop(null);}
        };
      }
      function more(id){return control('⋯',e=>openMenu(e,id),{className:'wc-more','aria-label':tr("管理 {p0}",{p0:folders.get(id)?.name??leaves.get(id)?.item.name}),'aria-haspopup':'menu'});}
      function branch(id) {
        if(!visible.has(id))return null;
        const folder=folders.get(id), leaf=leaves.get(id);
        const expanded = folder ? folderOpen(id) : tree.detail === id;
        function reveal() {
          if (folder) showFolder(id, !expanded);
          else changeTree(previous => ({...previous, detail:previous.detail === id ? '' : id}));
        }
        return h('div',{key:id,className:'wc-branch'},h('div',{className:'wc-library-row','data-node':id,...dragProps(id),onContextMenu:e=>openMenu(e,id)},
          h('button',{type:'button',className:'wc-lead','aria-expanded':expanded,onClick:reveal},
            h('span',{className:'wc-chevron','data-open':expanded},h(IconChevronDownOutlineRegular,{size:12})),
            libraryIcon(folder?'folder':leaf.kind),h('span',{className:'wc-lead-text'},h('span',null,folder?.name??leaf.item.name),
              folder ? folder.description&&h('small',null,folder.description) : h('small',{className:'wc-source-hint', title:leaf.sourceHint},leaf.sourceHint))),
          folder&&h(Switch,{label:tr("启用文件夹 {p0}",{p0:folder.name}),checked:folderOn(id),disabled:busy,onChange:value=>action({action:'library',operation:'gate',id,value})}),more(id)),
          expanded&&(folder?h('div',{className:'wc-children'},(groups.get(id)??[]).map(branch)):renderItem(leaf,false)));
      }
      const name=id=>folders.get(id)?.name??leaves.get(id)?.item.name??'';
      const editTitles={create:tr("新建文件夹"),edit:tr("编辑文件夹"),move:tr("移动到…"),dissolve:tr("解散文件夹")};
      const menuButton=(title,fn)=>control(title,fn,{role:'menuitem'});
      const folderMenu=folders.has(menu?.id);
      return h(React.Fragment,null,
        h('div',{className:'wc-library-bar'},h(SegmentedTabs,{label:tr("能力类型"),value:tab,size:'sm',onChange:setTab,items:[['all',tr("全部"),entries.length],['skills','Skills',view.skills.length],['mcp','MCP',view.mcp.length]].map(([value,label,count])=>({value,label:label+' ('+count+')',id:tabId+'-'+value,panelId}))}),
          h('div',{role:'group','aria-label':tr("显示方式"),className:'wc-modes'},...['tree','flat'].map(value=>control(value==='tree'?tr("文件夹"):tr("平铺卡片"),()=>setMode(value),{key:value,'aria-pressed':mode===value})))),
        h('div',{className:'wc-row'},h(Input,{className:'wc-input wc-grow',type:'search','aria-label':tr("搜索能力"),placeholder:tr("搜索名称、说明或来源路径"),value:search,onChange:e=>setSearch(e.target.value)}),
          control(tr("新建文件夹"),()=>editor('create'),{variant:'outline'})),
        h('div',{id:panelId,role:'tabpanel','aria-labelledby':tabId+'-'+tab,className:'wc-library-list',onContextMenu:e=>openMenu(e),...dragProps('')},
          mode==='tree'?(groups.get('')??[]).map(branch):flat.map(row=>h('div',{key:row.id,className:'wc-flat','data-node':row.id,...dragProps(row.id),onContextMenu:e=>openMenu(e,row.id)},h('div',{className:'wc-flat-head'},h('span',null,(row.kind==='mcp'?'MCP':'Skill')+' · '+crumbs(path(row.id))),more(row.id)),renderItem(row))),
          !(mode==='tree'?visible.size:flat.length)&&h('p',{className:'wc-muted'},tr("没有匹配的能力。"))),
        menu&&h('div',{ref:menuRef,popover:'manual',role:'menu',className:'wc-folder-menu',onKeyDown:e=>{if(e.key==='Escape'){setMenu(null);opener.current?.focus?.();}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...menuRef.current.querySelectorAll('button')];buttons[(buttons.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}},onBlur:e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setMenu(null);}},
          menuButton(folderMenu?tr("新建子文件夹"):tr("新建文件夹"),()=>editor('create',menu.id)),
          folderMenu&&menuButton(editTitles.edit,()=>editor('edit',menu.id)),
          menu.id&&menuButton(editTitles.move,()=>editor('move',menu.id)),
          folderMenu&&menuButton(workspace?tr("继承全局开关"):tr("使用默认"),()=>{setMenu(null);action({action:'library',operation:'gate',id:menu.id,value:null});}),
          folderMenu&&menuButton(editTitles.dissolve,()=>editor('dissolve',menu.id))),
        edit&&h('dialog',{ref:dialogRef,className:'wc-folder-dialog','aria-label':editTitles[edit.operation],onCancel:()=>setEdit(null)},h('form',{onSubmit:submit},
          h('strong',null,editTitles[edit.operation]),h('span',{className:'wc-muted'},edit.operation==='create'?crumbs(edit.parent?[...path(edit.parent),edit.parent]:[]):name(edit.id)),
          ['edit','create'].includes(edit.operation)&&h(React.Fragment,null,h('label',null,tr("名称"),h(Input,{autoFocus:true,required:true,maxLength:128,value:edit.name,onChange:e=>setEdit({...edit,name:e.target.value})})),h('label',null,tr("描述（选填）"),h('textarea',{rows:2,maxLength:1024,value:edit.description,onChange:e=>setEdit({...edit,description:e.target.value})}))),
          edit.operation==='move'&&h('label',null,tr("目标文件夹"),h('select',{value:edit.parent,onChange:e=>setEdit({...edit,parent:e.target.value})},h('option',{value:''},tr("顶层")),...[...folders].filter(([id])=>id!==edit.id&&!path(id).includes(edit.id)).map(([id])=>h('option',{key:id,value:id},crumbs([...path(id),id]))))),
          edit.operation==='dissolve'&&h('p',null,tr("其中的条目和子文件夹会移至上一级。")),
          error&&h('p',{className:'wc-error',role:'alert'},messageText(error)),
          h('div',{className:'wc-dialog-actions'},control(tr("取消"),()=>setEdit(null)),h(Button,{type:'submit',variant:'primary',disabled:busy||(['create','edit'].includes(edit.operation)&&!edit.name.trim())},edit.operation==='create'?tr("创建"):edit.operation==='dissolve'?tr("解散"):tr("保存"))))));
    }
    function libraryIcon(kind){
      const paths={folder:'M2 7V5a1 1 0 0 1 1-1h6l2 3h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z',skills:'M12 5v15M12 5Q8 2 2 4v14q6-2 10 2 4-4 10-2V4q-6-2-10 1',mcp:'M8 2v5m8-5v5M5 7h14v4a7 7 0 0 1-14 0zM12 18v4'};
      return h('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[kind]}));
    }
    function CapabilitySettings({ getModelContext, modelContextKey, modelFallback, registeredWorkspaces, languageTarget, saveLanguageTarget, uiLocale }) {
      const [workspace, setWorkspace] = React.useState(''), [view, setView] = React.useState(null);
      const [tab, setTab] = React.useState('all'), [search, setSearch] = React.useState(''), [error, setError] = React.useState('');
      const [operating, setBusy] = React.useState(false), [loading, setLoading] = React.useState(true), [message, setMessage] = React.useState(''), [path, setPath] = React.useState('');
      const [settingsTab, setSettingsTab] = React.useState(null), [translationKey, setTranslationKey] = React.useState('');
      const [mode, changeMode] = React.useState(() => {
        try { return localStorage.getItem('capabilityDesk.libraryView') === 'flat' ? 'flat' : 'tree'; } catch { return 'tree'; }
      });
      function setMode(value) {
        changeMode(value);
        try { localStorage.setItem('capabilityDesk.libraryView', value); } catch {}
      }
      const expansion = useLibraryExpansion();
      const settingsButton = React.useRef(null);
      function closeSettings() {
        setSettingsTab(null);
        requestAnimationFrame(() => settingsButton.current?.focus({preventScroll:true}));
      }
      const busy=operating||loading;
      const [progress, setProgress] = React.useState(''), [showTranslation, setShowTranslation] = React.useState(true);
      const translating = React.useRef(null), mutation = React.useRef(0);
      const [translationJobs, setTranslationJobs] = React.useState(new Map());
      const [targetDraft, setTargetDraft] = React.useState(languageTarget);
      React.useEffect(() => { setTargetDraft(languageTarget); }, [languageTarget]);
      const getTranslationContext = () => ({ ...getModelContext(), targetLanguage: languageTarget, uiLocale });
      const epoch = React.useRef(0), locked = React.useRef(false), revision = React.useRef(null);
      React.useEffect(() => {
        const current = ++epoch.current; setLoading(true); setError(''); setBusy(false); locked.current = false; setProgress(''); setTranslationJobs(new Map());
        const pool = { jobs: new Map(), queue: [], active: 0, cancelled: false, total: 0, completed: 0, skipped: 0, failed: 0 };
        translating.current = pool;
        async function load() {
          if (locked.current || pool.jobs.size) return;
          const version = mutation.current;
          try {
            const context = getTranslationContext();
            const params = new URLSearchParams({ workspace, targetLanguage: languageTarget, uiLocale, ...(context.sessionId ? { sessionId: context.sessionId } : {}), ...(context.selection ? { provider: context.selection.provider, model: context.selection.model } : {}) });
            const data = await request('/state?' + params);
            if (epoch.current !== current || locked.current || pool.jobs.size || mutation.current !== version) return;
            revision.current = data.revision; setView(data);setLoading(false);
          } catch (cause) { if (epoch.current === current) setError(cause.message); }
        }
        load(); const timer = setInterval(() => { if (!document.hidden) load(); }, 4000);
        return () => { ++epoch.current; clearInterval(timer); pool.cancelled = true; for (const job of pool.jobs.values()) job.cancel.abort(); pool.queue.length = 0; };
      }, [workspace, languageTarget, uiLocale, modelContextKey]);
      async function action(value) {
        if (locked.current || busy || !view) return;
        const current = epoch.current; ++mutation.current; locked.current = true; setBusy(true); setError(''); setMessage('');
        try {
          const data = await request('/action', { workspace, revision: revision.current, ...getTranslationContext(), ...value });
          if (epoch.current === current) { revision.current = data.revision; setView(data); setMessage(value.action === 'refresh' ? tr("发现列表已刷新。") : value.action === 'library' ? tr("已保存。") : tr("已保存，当前及后续 Agent 调用即时使用新规则。")); }
          if (epoch.current !== current) return false;
          if (value.action === 'workspace') { setPath(''); setWorkspace(data.workspace); }
          return true;
        } catch (cause) { if (epoch.current === current) setError(cause.message); }
        finally { if (epoch.current === current) { locked.current = false; setBusy(false); } }
      }
      const button = (text, onClick, options = {}) => h(Button, { variant: 'outline', onClick, disabled: busy, ...options }, text);
      const tabId=React.useId(),panelId='wc-panel-'+tabId;
      const settingsId = React.useId(), settingsPanel = settingsId + '-panel';
      const workspaceOptions = new Map((view?.workspaces ?? []).map(item => [item.path, item]));
      // The sidebar's live store wins over older HTTP responses, including polling in flight.
      for (const item of registeredWorkspaces) if (item.title) workspaceOptions.set(item.path, item);
      const query = search.trim().toLowerCase();
      const nodes = new Map((view?.library ?? []).map(node => [node.id, node]));
      const entries = ['skills','mcp'].flatMap(kind => (view?.[kind] ?? []).map(item => {
        const id = kind === 'skills' ? 'skill:' + item.name : 'mcp:' + item.id;
        const fields = [item.name, item.description, item.path, item.source, item.workspace, item.translation?.title, item.translation?.description];
        const locations = item.locations ?? [];
        const labels = locations.map(location => {
          const workspaceTitle = workspaceOptions.get(location.workspace)?.title || location.workspace.split(/[\\/]/).filter(Boolean).at(-1);
          fields.push(workspaceTitle, location.workspace, location.app, location.shortPath, location.path, location.target);
          return [workspaceTitle || location.app, location.shortPath].filter(Boolean).join(' · ');
        });
        const sourceHint = (labels[0] || tr("已注册来源")) + (labels.length > 1 ? ' · +' + (labels.length - 1) : '');
        for (let parent = nodes.get(id)?.parent; parent; parent = nodes.get(parent)?.parent) {
          const folder = nodes.get(parent);
          fields.push(folder.name, folder.description);
        }
        return { id, kind, item, sourceHint, match: fields.filter(Boolean).some(text => text.toLowerCase().includes(query)) };
      }));
      const translationItems = entries.filter(row => row.match && (tab === 'all' || tab === row.kind)).flatMap(({id,item}) => [
        { key:id, item, name:item.name }, ...(item.toolDetails ?? []).map(tool => ({key:'tool:' + tool.name, item:tool, name:item.name + ' › ' + tool.name}))
      ]);
      const selectedTranslation = translationItems.find(row => row.key === translationKey) ?? translationItems[0];
      function translate(keys, { force = false, clear = false } = {}) {
        const pool = translating.current;
        if (locked.current || busy || !keys.length || !pool || pool.cancelled) return;
        if (!pool.jobs.size) { pool.total = 0; pool.completed = 0; pool.skipped = 0; pool.failed = 0; }
        const current = epoch.current, context = getTranslationContext();
        setError(''); setMessage(''); ++mutation.current;
        for (const key of new Set(keys)) {
          if (pool.jobs.has(key)) continue;
          const job = { key, force, clear, context, workspace, cancel: new AbortController(), status: 'queued' };
          pool.jobs.set(key, job); pool.queue.push(job); pool.total++;
        }
        function publish() {
          if (pool.cancelled || epoch.current !== current) return;
          setTranslationJobs(new Map([...pool.jobs].map(([key, job]) => [key, job.status])));
          setProgress(pool.jobs.size ? tr("翻译任务：{p0} 项处理中 · {p1} 项排队 · 已完成 {p2}/{p3}", { p0: pool.active, p1: pool.queue.length, p2: pool.completed, p3: pool.total }) : '');
        }
        function mergeTranslation(data, key) {
          // Concurrent responses carry snapshots: merge only this item's translation,
          // preserving rules and other completed translations from newer responses.
          const targets = new Map();
          for (const item of data.skills) targets.set('skill:' + item.name, item.translation);
          for (const item of data.mcp) { targets.set('mcp:' + item.id, item.translation); for (const tool of item.toolDetails ?? []) targets.set('tool:' + tool.name, tool.translation); }
          setView(previous => previous && ({ ...previous,
            skills: previous.skills.map(item => key === 'skill:' + item.name ? { ...item, translation: targets.get(key) ?? null } : item),
            mcp: previous.mcp.map(item => ({ ...item, ...(key === 'mcp:' + item.id ? { translation: targets.get(key) ?? null } : {}),
              toolDetails: item.toolDetails?.map(tool => key === 'tool:' + tool.name ? { ...tool, translation: targets.get(key) ?? null } : tool) })) }));
        }
        function pump() {
          if (pool.cancelled || epoch.current !== current) return;
          while (pool.active < 8 && pool.queue.length) {
            const job = pool.queue.shift(); pool.active++; job.status = job.clear ? 'clearing' : 'translating';
            (job.clear ? request('/translation/clear', { workspace: job.workspace, ...job.context, keys: [job.key] }, job.cancel.signal) : translationTask({ workspace: job.workspace, ...job.context, force: job.force, keys: [job.key] }, job.cancel.signal))
              .then(result => {
                if (pool.cancelled || epoch.current !== current) return;
                mergeTranslation(result.view, job.key); pool.skipped += result.skipped ?? 0;
                if (!job.clear) setShowTranslation(true);
              }).catch(cause => {
                if (!pool.cancelled && epoch.current === current && cause.name !== 'AbortError') { pool.failed++; setError(cause.message); }
              }).finally(() => {
                pool.active--; pool.completed++; pool.jobs.delete(job.key);
                if (pool.cancelled || epoch.current !== current) return;
                pump(); publish();
                if (!pool.jobs.size && !pool.failed) setMessage(job.clear && pool.total === 1 ? tr("已去除翻译，恢复原文。") : tr("已处理 {p0} 条，{p1} 条已是目标语言 · {p2}", { p0: pool.completed, p1: pool.skipped, p2: view.translation.target.label }));
              });
          }
          publish();
        }
        pump();
      }
      function translateIcon() {
        return h('svg', { width:18, height:18, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:1.7, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true },
          h('path', { d:'M2 5h12M7 2v3m-3 3 6 6M12 5c-1 4-4 7-8 9m8 8 5-10 5 10m-8-4h6' }));
      }
      function translationActions(item, key) {
        const state = translationJobs.get(key), pending = !!state;
        const unavailable = !view.translation.available ? messageText(view.translation.error || tr("请先选择模型")) : null;
        const hint = state === 'queued' ? tr("已加入翻译队列") : pending ? tr("正在处理此项…") : unavailable ?? tr("使用当前模型重新翻译并更新缓存");
        const clearHint = tr("去除该项目标语言的翻译缓存并恢复原文");
        return h('div', { className: 'wc-translation-actions', 'data-translation-state': state ?? 'idle' },
          h(Tooltip, { label: clearHint, portal: true, side: 'bottom', delayMs: 400 }, button(
            h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
              h('path', { d: 'm16 3 5 5-11 11H5l-3-3L16 3Zm-9 8 7 7M9 21h13' })),
            () => translate([key], { clear: true }), { variant: 'ghost', size: 'sm', className: 'wc-clear-translation-icon', disabled: busy || pending || !item.translation, 'aria-label': tr("去除翻译 ") + item.name, title: clearHint })),
          h(Tooltip, { label: hint, portal: true, side: 'bottom', delayMs: 400 }, button(translateIcon(), () => translate([key], { force: true }),
            { variant: item.translation?.status === 'translated' && showTranslation ? 'toolbar' : 'ghost', size: 'sm', className: 'wc-translate-icon', disabled: busy || pending || !view.translation.available, 'aria-busy': pending, 'aria-label': tr("重新翻译 ") + item.name, title: hint })));
      }
      function description(item) {
        const translated = showTranslation && item.translation?.status !== 'same_language' && item.translation;
        return h(React.Fragment, null,
          translated?.title && translated.title !== item.name && h('p', { className: 'wc-translated-title' }, translated.title),
          translated?.description ? h(React.Fragment, null, h('p', { className: 'wc-description wc-translated' }, translated.description),
            h('details', { className: 'wc-source' }, h('summary', null, tr("查看原文")), h('p', { className: 'wc-description' }, item.description))) : item.description && h('p', { className: 'wc-description' }, item.description),
          item.translation?.status === 'same_language' && h('p', { className:'wc-muted' }, tr("已是目标语言")));
      }
      function renderItem({id,item,kind,sourceHint}, showSource = true) {
        const isMcp = kind === 'mcp', key = isMcp ? item.id : item.name;
        const foreign = isMcp && item.workspace && workspace !== item.workspace;
        const select=h(RuleSelect,{label:item.name+tr(" 规则"),value:item.rule===null?'inherit':String(item.rule),disabled:busy||!!view.error||!!foreign,options:[{id:'inherit',label:workspace?tr("继承全局"):tr("使用默认")},{id:'true',label:tr("启用")},{id:'false',label:tr("禁用")}],onChange:value=>action({action:'rule',kind,key,value:value==='inherit'?null:value==='true'})});
        return h('article', { className: 'wc-card', key, 'data-capability': key },
          h('div', { className: 'wc-row' }, h('div', {className:'wc-entry-heading'}, h('strong', { className: 'wc-name' }, item.name),
              showSource && h('small', { className:'wc-source-hint', title:sourceHint }, sourceHint)),
            h('span', { className: 'wc-badge ' + (item.enabled ? 'wc-on' : 'wc-off') }, item.enabled ? tr("可用") : isMcp && item.requested && !item.approved ? tr("待批准") : tr("已禁用")), select),
          description(item),
          foreign && h('p', { className: 'wc-muted' }, tr("切换到该来源工作区后可设置。")),
          item.blockedBy && h('p', { className: 'wc-muted' }, tr("已随文件夹「{p0}」停用", { p0: item.blockedBy })),
          item.mixedOfficeRules && h('p', { className: 'wc-muted' }, tr("旧 Office 格式的权限不同。请选择统一的 Office 规则。")),
          isMcp && h(React.Fragment, null,
            h('p', { className: 'wc-muted' }, item.transport + ' · ' + item.launch),
            h('p', { className: 'wc-muted' }, statusLabels[item.status] + ' · ' + item.tools + tr(" 个工具")),
            item.toolDetails?.length > 0 && h('details', null,
              h('summary', null, tr("工具说明 (") + item.toolDetails.length + ')'),
              h('div', { className: 'wc-tools' }, item.toolDetails.map(tool => h('div', { className: 'wc-tool', key: tool.name },
                h('p', { className: 'wc-name' }, tool.name), description(tool), translationActions(tool, 'tool:' + tool.name))))),
            item.envNames?.length > 0 && h('p', { className: 'wc-source' }, tr("环境变量名称：") + item.envNames.join('、')),
            item.problem && h('p', { className: 'wc-error' }, item.problem),
            !item.native && !item.approved && item.valid && !foreign && button(tr("批准配置并启用连接"), () => action({ action: 'approve', kind: 'mcp', key, value: true, fingerprint: item.fingerprint }), { variant:'primary', disabled: busy || !!view.error }),
            item.approved && !item.native && h('p', { className: 'wc-source' }, tr("此配置已批准；修改源配置后需要重新批准。"))),
          workspace && h('p', { className: 'wc-source' }, tr("全局：") + (item.global ? tr("启用") : tr("禁用")) + (item.rule === null ? tr(" · 当前继承全局") : tr(" · 当前使用工作区规则"))),
          h('div', { className:'wc-item-footer' },
            h('details', { className:'wc-source wc-item-path' }, h('summary', null, tr("完整来源")),
              (item.locations?.some(location => location.path) ? item.locations.filter(location => location.path) : [{ path: item.path || item.source }])
                .map((location, index) => h('div', { key:index }, h('p', null, location.path), location.target && h('p', null, '↳ ' + location.target)))),
            translationActions(item, id)));
      }
      return h('section', { className:'wc-page' },
        error && h(Toast,{key:error,text:messageText(error),icon:h(IconWarningOutlineRegular,{size:16}),holdMs:6000,onDone:()=>setError('')}), view?.error && h('p', { className: 'wc-error', role: 'alert' }, messageText(view.error)),
        message && h(Toast,{key:message,text:messageText(message),tone:'success',onDone:()=>setMessage('')}),
        progress && h(Toast,{text:messageText(progress),holdMs:90000,onDone:()=>{}}),
        h('div',{className:'wc-section'},
          h('h2',null,tr("Skill 与 MCP")),
          h('div',{className:'wc-settings-link'},h('p',{className:'wc-muted'},tr("设置列表显示、默认启用规则、扫描来源与翻译。")),button(tr("设置"),()=>setSettingsTab('general'),{ref:settingsButton,disabled:!view,variant:'ghost',size:'sm',icon:h(IconSettingsOutlineRegular,{size:16}),'aria-haspopup':'dialog'})),
        h('div', { className: 'wc-row wc-scope-controls' }, h('div', { className: 'wc-grow wc-scope-field' }, h('span',null,tr("规则范围")),h(ScopeSelect,{value:workspace,disabled:busy,workspaces:[...workspaceOptions.values()].sort((a,b)=>a.path.localeCompare(b.path)),onChange:setWorkspace})),
          button(tr("重新发现"), () => action({ action: 'refresh' }), { disabled: busy || !view })),
        h('div', { className:'wc-workspace-add' }, h('span', { className: 'wc-muted' }, tr("添加已有目录的工作区规则")),
          h('div', { className: 'wc-row' }, h(Input, { className: 'wc-grow wc-input', 'aria-label': tr("工作区绝对路径"), placeholder: tr("/home/用户名/项目"), value: path, onChange: event => setPath(event.target.value) }),
            button(tr("添加工作区"), () => action({ action: 'workspace', workspace: path }), { disabled: busy || !view || !path.startsWith('/') }))),
          view ? h(React.Fragment,null,
            h(Library,{view,workspace,tab,setTab,search,setSearch,entries,mode,setMode,renderItem,action,busy:busy||!!view.error,panelId,tabId,error,expansion}),
          view.issues.length > 0 && h('details', null, h('summary', null, tr("发现过程中的问题 (") + view.issues.length + ')'), ...view.issues.map(item => h('p', { className: 'wc-source', key: item.source }, item.source + '：' + item.message))),
          !view.complete && h('p', { className: 'wc-muted' }, tr("部分 Skill 目录尚未完成扫描，请重新发现。")),

            h('p',{className:'wc-muted'},tr("这些规则控制 Agent 的 Skill 加载和 MCP 调用；源文件不会被修改。设置已持久保存，服务重启后仍然有效。")))
            : h('p',{className:'wc-muted'},tr("正在读取能力列表…"))),
        settingsTab && view && h(Modal, {
          open:true, title:tr("Skill 与 MCP 设置"), closeLabel:tr("关闭"), onClose:closeSettings,
          className:'wc-preferences-dialog', contentClassName:'wc-preferences-content',
          footer:h('div',{className:'wc-preferences-footer'},h(Button,{variant:'outline',onClick:closeSettings},tr("完成")))
        },
          h(SegmentedTabs,{label:tr("设置分类"),size:'sm',value:settingsTab,onChange:setSettingsTab,
            items:[['general',tr("常规")],['translation',tr("翻译")]].map(([value,label])=>({value,label,id:settingsId+'-'+value,panelId:settingsPanel}))}),
          h('div',{className:'wc-preferences',key:settingsTab,id:settingsPanel,role:'tabpanel','aria-labelledby':settingsId+'-'+settingsTab},
          settingsTab === 'general' ? h(React.Fragment,null,
          h('section',null,h('h3',null,tr("列表显示")),h('div',{className:'wc-card wc-defaults'},
            h(Toggle,{label:tr("记住列表展开状态"),checked:expansion.remember,onChange:remember=>expansion.change({remember})}),
            h('div',{className:'wc-start-setting'},
              h('span',null,tr("下次打开文件夹时"),h('small',{className:'wc-muted'},tr("关闭记忆后生效。"))),
              h('div',{className:'wc-modes',role:'group','aria-label':tr("下次打开文件夹时")},
                ...[[true,tr("全部展开")],[false,tr("全部收起")]].map(([startExpanded,label])=>h(Button,{
                  key:label,type:'button',size:'sm',variant:'ghost',disabled:expansion.remember,
                  'aria-pressed':expansion.startExpanded===startExpanded,onClick:()=>expansion.change({startExpanded})
                },label)))))),
          h('section',null,h('h3',null,tr("默认启用规则")),h('p',{className:'wc-muted'},tr("适用于继承全局默认值的条目。")),
            h('div',{className:'wc-card wc-defaults'},...['skills','mcp'].map(kind=>h(Toggle,{key:kind,label:kind==='skills'?tr("新发现的 Skill 默认启用"):tr("已批准的 MCP 默认启用"),checked:view.defaults[kind],disabled:busy||!!view.error,onChange:value=>action({action:'defaults',scope:'global',kind,value})})))),
          h('section',null,h('h3',null,tr("来源扫描")),h('div',{className:'wc-card'},
            h(Toggle,{label:tr("自动扫描 DSH 的 Skill 目录（全局）"),checked:view.discovery.includeDshSkills !== false,disabled:busy||!!view.error,onChange:value=>action({action:'discovery',source:'dsh',value})}),
            h('p',{className:'wc-muted'},tr("读取 DSH 用户目录和当前工作区的 .dsh/skills。")),
            h(Toggle,{label:tr("扫描其他应用的 Skill / MCP（全局）"),checked:view.discovery.includeExternal,disabled:busy||!!view.error,onChange:value=>action({action:'discovery',source:'external',value})}),
            h('p',{className:'wc-muted'},tr("可选读取 CC Switch 共享 Skill 目录，以及 Codex、Claude、Cursor 配置。扫描只读取来源；新能力默认禁用，MCP 首次连接仍需批准。"))))) :
          h('section',{'aria-label':tr("翻译")},h('div',{className:'wc-card'},
            h('form', { className: 'wc-row wc-language-controls', onSubmit: async event => { event.preventDefault(); if (busy) return; setBusy(true); setError('');setMessage(''); try { await saveLanguageTarget(targetDraft); setMessage(tr("翻译目标语言已保存。")); } catch (cause) { setError(cause.message); } finally { setBusy(false); } } },
              h('label', { className: 'wc-grow wc-field' }, tr("翻译成"), h(Input, { className:'wc-input wc-language-input', value: targetDraft, maxLength: 160, list: 'wc-language-targets', 'aria-label': tr("翻译成"), placeholder: tr("跟随界面语言"), onChange: event => setTargetDraft(event.target.value), disabled: busy })),
              h('datalist', { id: 'wc-language-targets' }, ...[tr("简体中文"), tr("繁體中文"), 'English', tr("日本語"), 'Español', 'Français', 'Deutsch', 'Русский', 'Português'].map(value => h('option', { key: value, value }))),
              h(Button, { variant:'outline', type: 'submit', disabled: busy || targetDraft === languageTarget }, tr("保存语言"))),
            h('p', { className: 'wc-muted' }, tr("翻译模型：") + ((getModelContext().selection ?? view.translation.model) ? (getModelContext().selection ?? view.translation.model).model + (modelFallback?tr("（会话模型不可用，跟随 DSH 当前默认模型）"):tr("（跟随当前界面）")) : tr("请先选择模型"))),
            !view.translation.available && view.translation.error && h('p',{className:'wc-muted',role:'status'},messageText(view.translation.error)),
            h(Toggle,{label:tr("显示译文"),checked:showTranslation,onChange:setShowTranslation}),
            button(tr("翻译当前列表"),()=>translate(translationItems.map(row=>row.key)),{disabled:busy||!view.translation.available||!translationItems.length}),
            selectedTranslation && h('details',null,h('summary',null,tr("单项翻译")),h('div',{className:'wc-row wc-translation-picker'},h('label',{className:'wc-field wc-grow'},tr("选择条目"),h('select',{value:selectedTranslation.key,onChange:e=>setTranslationKey(e.target.value)},...translationItems.map(row=>h('option',{key:row.key,value:row.key,'data-job':translationJobs.get(row.key)},row.name)))),translationActions(selectedTranslation.item,selectedTranslation.key))),
            h('p',{className:'wc-muted'},tr("点击后使用当前界面所选模型翻译名称和说明，结果保存在本地缓存。同语默认保留原文，单项按钮可强制翻译。原始标识符和 Agent 调用保持不变。")))))));
    }
    function apply(ctx) {
      ctx.effect(() => installLocale(ctx), 'locale: dictionaries');
      ctx.effect(() => { const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style); return () => style.remove(); }, 'capabilities: styles');
      const languageForm = ctx.configForms.get('workspace-capabilities');
      const subscribeLanguage = listener => languageForm.subscribe(listener), languageSnapshot = () => languageForm.getSnapshot();
      const subscribeLocale = listener => ctx.locale.subscribe(listener), localeSnapshot = () => ctx.locale.getSnapshot();
      const subscribeWorkspaces = listener => ctx.workspaces.list.subscribe(listener);
      const getWorkspaceSnapshot = () => ctx.workspaces.list.getSnapshot();
      const subscribeSession=listener=>ctx.uiSession.current.subscribe(listener),getSessionSnapshot=()=>ctx.uiSession.current.getSnapshot();
      const emptyModel={current:null,routable:null};
      function getModelContext() {
        const sessionId = ctx.uiSession.current.getSnapshot()?.key;
        if (!sessionId) return {};
        try { const model = ctx.modelDirectories.directoryFor(sessionId).store.getSnapshot();if(model.routable===false)return {};const selection=model.current;return { sessionId, ...(selection ? { selection } : {}) }; }
        catch { return { sessionId }; }
      }
      function Page() {
        const session=React.useSyncExternalStore(subscribeSession,getSessionSnapshot);
        const directory=React.useMemo(()=>{try{return session?.key?ctx.modelDirectories.directoryFor(session.key):null;}catch{return null;}},[session?.key]);
        const subscribeModel=React.useCallback(listener=>directory?.store.subscribe(listener)??(()=>{}),[directory]),getModelSnapshot=React.useCallback(()=>directory?.store.getSnapshot()??emptyModel,[directory]);
        const model=React.useSyncExternalStore(subscribeModel,getModelSnapshot);
        const modelContextKey=JSON.stringify([session?.key,model.current?.provider,model.current?.model,model.current?.reasoningEffort,model.routable===false]);
        const snapshot = React.useSyncExternalStore(subscribeWorkspaces, getWorkspaceSnapshot);
        const language = React.useSyncExternalStore(subscribeLanguage, languageSnapshot), locale = React.useSyncExternalStore(subscribeLocale, localeSnapshot);
        const saveLanguageTarget = async value => { if (!await languageForm.set('translationTargetLanguage', value.trim())) throw new Error(tr("翻译目标语言未保存，请刷新后重试。")); };
        return h(CapabilitySettings, { getModelContext, modelContextKey, modelFallback:model.routable===false,registeredWorkspaces: snapshot.items, languageTarget: language.value?.translationTargetLanguage ?? '', saveLanguageTarget, uiLocale: locale.active });
      }
      ctx.slots.inject('settings.section', () => ctx.slots.register({ name:'settings.section',locale:NS, id: 'workspace-capabilities', order: 20, label: () => tr("Skill 与 MCP") }, Page));
    }
    return { name: 'workspace-capabilities-client', inject: ['slots', 'uiSession', 'modelDirectories', 'workspaces', 'configForms', 'locale'], apply };
  }
});
