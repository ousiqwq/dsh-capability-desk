# Capability Desk · Skill 与 MCP

**简体中文** | [English](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.en.md)

在 DeepSeek Harness 中集中管理 Skill 和 MCP，按工作区设置可用能力，用文件夹组织条目，并在界面里查看或翻译说明。

## 隔离安装

此本地版 **1.4.0-local.5** 适配 **DSH Web 0.4.1-alpha.1**，使用 Node.js 26.13.1。请先将 HOME、DSH_HOME、临时目录及缓存指向独立测试目录，确认当前 dsh 指向目标版本。在源码根目录构建。已有安装包时只需在安装包目录执行最后一行。

~~~sh
npm ci --ignore-scripts --no-fund --no-audit
npm run check
npm test
npm pack
dsh plugin --profile web add "$PWD/dsh-plugin-workspace-capabilities-1.4.0-local.5.tgz"
~~~

重启该测试配置，在「插件管理」中确认 **Skill 与 MCP** 已启用。不要将测试实例与生产实例共用 HOME 或 DSH_HOME。供宿主加载的 dist 由 src 下的 TypeScript、TSX 构建。真实模型、外部应用和第三方 MCP 的访问只在明确开通后使用。

工作区按已保存环境的主目录分配规则。多个工作区共用一个目录时，会合并展示名称，放宽单项或文件夹规则前需确认。改名保留原规则，变更主目录不会复制许可。附加目录与远程同名路径不继承本机授权，远端独立规则暂未提供。

恢复旧版时，停止测试配置，用升级前同一时间点的宿主、插件、配置、policy.json 和 translations.json 的副本整体恢复。默认数据目录为 DSH_HOME 下的 workspace-capabilities。若策略文件损坏，插件会暂停放行，检查备份后再恢复。浏览器测试及历史用例见 docs/TESTING.md。

## 打开列表并整理能力

打开 **设置 → Skill 与 MCP**。「全局默认」显示所有已发现的条目，可设置 Skill 的默认启用规则。工作区可继承或覆盖全局规则。名称下方的来源标记显示工作区、DSH 或其他应用及简化路径。


1. **显示方式**可在文件夹和平铺卡片之间切换。
2. **文件夹**支持嵌套与整体开关。用「新建文件夹」添加分类，把 Skill、MCP 或子文件夹拖入其中，也可从右键菜单选择「移动到…」。

## 查看 MCP 连接和工具

管理列表会保留已配置但尚未连接的 MCP。标准和 PTC 模式按当前成员及工作区的规则提供工具。若在模型生成回复时禁用工具，执行前仍会核对权限。

切到「MCP」并选「平铺卡片」可直接查看连接状态和工具说明。外部 MCP 首次连接前需要批准其配置。


## 列表、扫描与翻译

「设置 → 来源扫描」中可分别控制 DSH Skill 目录和其他应用的 Skill / MCP 扫描。DSH 扫描默认开启。选择工作区规则范围，可查看该工作区的 `.dsh/skills/`。发现的条目按默认启用规则或单项规则生效。

「设置」也可控制列表展开记忆和翻译。「翻译」可设置目标语言并批量翻译当前列表。文件夹视图展开条目后，或在平铺卡片中，可对单个条目翻译或清除译文。


译文保存在本地，只影响显示。工作区规则对标准、PTC 和子代理生效。

## 许可证

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
