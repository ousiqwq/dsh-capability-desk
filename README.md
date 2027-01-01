# Capability Desk · Skill 与 MCP

**简体中文** | [English](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.en.md)

在 DeepSeek Harness 中集中管理 Skill 和 MCP，按工作区设置可用能力，用文件夹组织条目，并在界面里查看或翻译说明。

## 安装

GitHub 版 **1.4.0-local.5** 已在 **DSH Web 0.4.1-alpha.1** 和 **Node.js 26.13.1** 上验证。请在运行 DSH 的主机上选择一种方式安装。

**已安装 DSH CLI**

```sh
dsh plugin --profile web add https://github.com/ousiqwq/dsh-capability-desk/archive/refs/heads/main.tar.gz
```

**通过 npx**

```sh
npx --yes --package=@deepseek-ai/dsh@0.4.1-alpha.1 --package=pnpm@11.28.5 dsh plugin --profile web add https://github.com/ousiqwq/dsh-capability-desk/archive/refs/heads/main.tar.gz
```

使用其他配置时，把 `web` 换成对应的配置名。重启该配置后，在「插件管理」中确认插件已启用。以上命令从 GitHub 安装插件。

## 打开列表并整理能力

打开 **设置 → Skill 与 MCP**。「全局默认」显示所有已发现的条目，可设置 Skill 的默认启用规则。工作区可继承或覆盖全局规则。共用同一本地主目录的工作区共用一套规则。名称下方的来源标记显示工作区、DSH 或其他应用及简化路径。

![Skill 与 MCP 文件夹视图，标出视图切换和子文件夹](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/skills.png?v=readme-20261128)

1. **显示方式**可在文件夹和平铺卡片之间切换。
2. **文件夹**支持嵌套与整体开关。用「新建文件夹」添加分类，把 Skill、MCP 或子文件夹拖入其中，也可从右键菜单选择「移动到…」。

## 查看 MCP 连接和工具

管理列表会保留已配置但尚未连接的 MCP。传统模式（Standard）和智能体模式（PTC）按当前成员及工作区的规则提供工具。若在模型生成回复时禁用工具，执行前仍会核对权限。

切到「MCP」并选「平铺卡片」可直接查看连接状态和工具说明。外部 MCP 首次连接前需要批准其配置。

![MCP 平铺卡片，标出视图切换和工具说明](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/mcp.png?v=readme-20261128)

## 列表、扫描与翻译

「设置 → 来源扫描」中可分别控制 DSH Skill 目录和其他应用的 Skill / MCP 扫描。DSH 扫描默认开启。选择工作区规则范围，可查看该工作区的 `.dsh/skills/`。发现的条目按默认启用规则或单项规则生效。

「设置」也可控制列表展开记忆和翻译。「翻译」可设置目标语言并批量翻译当前列表。文件夹视图展开条目后，或在平铺卡片中，可对单个条目翻译或清除译文。

![Skill 与 MCP 的设置窗口，标出列表展开记忆](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/settings.png?v=readme-20261128)

译文保存在本地，只影响显示。工作区规则对传统模式、智能体模式和子代理生效。

## 许可证

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
