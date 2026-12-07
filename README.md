# Capability Desk · Skill 与 MCP

**简体中文** | [English](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.en.md)

在 DeepSeek Harness 中集中管理 Skill 和 MCP，按工作区设置可用能力，用文件夹组织条目，并在界面里查看或翻译说明。

## 安装

使用 Node.js **26.13.1 或以上**。支持 DSH Web **0.2.1-rc.3、0.2.1-rc.5、0.2.2-rc.2 和 0.2.3-alpha.2**。

**已安装 DSH CLI**

```sh
dsh plugin --profile web add github:ousiqwq/dsh-capability-desk
```

**通过 npx**

```sh
npx --yes --package=@deepseek-ai/dsh@0.2.3-alpha.2 --package=pnpm@11.28.5 dsh plugin --profile web add github:ousiqwq/dsh-capability-desk
```

在 DSH 主机上执行。如果使用其他配置，把 `web` 换成对应的 profile 名称。安装后在「插件管理」确认已启用。入口还未出现时，重启对应的 DSH 配置。

下方界面为 GitHub 版。

## 打开列表并整理能力

打开 **设置 → Skill 与 MCP**。「全局默认」显示所有已发现的条目，可设置 Skill 的默认启用规则。工作区可继承或覆盖全局规则。来源标记显示 Skill 所在的工作区。

![Skill 与 MCP 文件夹视图，标出视图切换和子文件夹](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/skills.png?v=readme-20261128)

1. **显示方式**可在文件夹和平铺卡片之间切换。
2. **文件夹**支持嵌套与整体开关。用「新建文件夹」添加分类，把 Skill、MCP 或子文件夹拖入其中，也可从右键菜单选择「移动到…」。

## 查看 MCP 连接和工具

切到「MCP」并选「平铺卡片」可直接查看连接状态和工具说明。外部 MCP 首次连接前需要批准其配置。

![MCP 平铺卡片，标出视图切换和工具说明](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/mcp.png?v=readme-20261128)

## 列表、扫描与翻译

「设置 → 来源扫描」中可分别控制 DSH Skill 目录和其他应用的 Skill / MCP 扫描。DSH 扫描默认开启。选择工作区规则范围，可查看该工作区的 `.dsh/skills/`。发现的条目按默认启用规则或单项规则生效。

「设置」也可控制列表展开记忆和翻译。「翻译」可设置目标语言并批量翻译当前列表。文件夹视图展开条目后，或在平铺卡片中，可对单个条目翻译或清除译文。

![Skill 与 MCP 的设置窗口，标出列表展开记忆](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/settings.png?v=readme-20261128)

译文保存在本地，只影响显示。工作区规则对标准、PTC 和子代理生效。

## 许可证

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
