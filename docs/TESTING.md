# Skill 与 MCP 1.4.0-local.3 验收

仅在独立的 Linux 目录、HOME 和 DSH_HOME 下使用。原运行层的 JS 已全部迁到 src。dist 是编译产物。tests 和 scripts 里的脚本只供测试和打包使用。docs/legacy-tests 保留原来依赖固定端口与跨插件夹具的历史用例文本，不执行这些文件。

## 编译和单测

使用 Node 26.13.1 和 npm 11.20.0。在本目录执行下列命令。

~~~sh
npm ci --ignore-scripts --no-fund --no-audit
npm run check
npm test
npm pack
~~~

npm run check 校验 strict TypeScript、语言键、占位符、包导出和目标宿主版本。npm test 使用真实的 0.4.1-alpha.1 Skill、MCP、工具注册表与本地测试客户端。不要修改 legacy-skill-policy.js 的函数格式，测试需要确认 1.2.1 旧包装器的原始函数身份。

## 独立实例复测

迁移工作区根目录记为 W，宿主启动器为 W/scripts/lab.py。使用启动器创建一次性配置，所有目录在 W/lab/cap 下，旧版使用 A，新版使用 B。

1. 在独立实例 work 下建空 .git 作为项目扫描边界。data/skills/demo-skill/SKILL.md 和 user/.codex/skills/external-skill/SKILL.md 需要相应名称及 description。向 data/mcp.json 中添加 calendar-fixture 条目，使用不执行的占位 command。用 minimal 解包和 start 启动对应版本。
2. 在插件源码根目录设 DSH_TEST_ROOT 指向启动器创建的实例根，DSH_TEST_ARTIFACTS 指向独立输出目录。浏览器脚本核对隔离进程、工作目录、HOME、DSH_HOME，仅访问该实例的回环地址。使用 Playwright 1.64.1 的 Chromium。npm run test:browser 在新实例创建文件夹并测试拖放。npm run test:workspaces 测试尚未创建会话的工作区、动态改名与过期响应。npm run test:menus 检查所有可选菜单在双语及三种视口下的位置与键盘行为，可设置 DSH_TEST_BROWSER=firefox 复测。
3. 单独新建 0.4.1 配置并安装插件。node tests/browser-environments.mjs 在该测试实例内新建合成工作区并验证共用目录授权、主目录变动与附加目录隔离。
4. 对模型测试另建一次性实例。仅在已执行 minimal 但尚未 start 的新配置中，用 tests/fixtures/setup-mock.py 加载离线适配器，需设置 W、DSH_LAB_NODE、PYTHONPATH 指向 W/scripts，参数为 cap 下的实例名。该操作会写入独立实例的模型预设和合成 MCP。启动后 npm run test:model 验收真实页面发起的翻译、清除、重译、来源开关与 MCP 连接审批。不向真实模型发送内容。
5. 对四预设测试用另一对离线模型实例，实例名分别以 -old 和 -new 结尾，运行 tests/fixtures/run-presets.py，传入这两个 cap 下的实例名。脚本通过本地模型请求无副作用的测试 ping，统计允许前后的调用次数。使用完毕由 lab.py stop 停止各自实例。

配套报告与截图置于 W/report/cap。真实提供商、OAuth、远程执行机均不属于这组隔离试验。

## 多页与性能复核

以下测试使用独立的 `lab/cap-review/<实例名>`，需设置 `PYTHONPATH="$W/scripts"`、`DSH_CAP_LAB=cap-review`、`DSH_LAB_NODE`、`DSH_TEST_ROOT` 和独立输出目录 `DSH_TEST_ARTIFACTS`。使用 `python3 -B` 运行 Python 脚本。各组分别重建实例。

- 两页冲突复验使用已安装新包的 B 实例，按前述步骤建 demo-skill，再运行 `node tests/browser-live-refresh.mjs`。测试会在隔离数据内实际修改规则，检查前台恢复、旧修订 409、慢响应期间单请求及关闭取消。脚本通过合成 visibilitychange 触发可见性变化。
- 性能对照在 minimal 后、start 前执行 `tests/fixtures/setup-benchmark.py before <实例名>`，启动后执行 `tests/fixtures/setup-benchmark.py after <实例名>`，随后运行 `node tests/browser-performance.mjs`。每轮用新实例，旧版与复核前后的新版各跑三轮，顺序轮换。React 元素属性仅用于观察同一元素提交情况，生产插件不读取 React 私有属性。正文计数不包含 HTTP 头。
- 使用 setup-mock.py 和 run-presets.py 的独立离线模型实例可设置 `DSH_TEST_CHAT=1`，检查 chat 预设。另一组新实例设置 `DSH_TEST_PENDING=1`，离线适配器给出工具块后暂停，测试在模型流结束前撤销规则，统计测试服务调用数。两组都要在初始化之前创建可发现的 demo-skill。
- 组合验证使用迁移工作区 scripts 目录的离线模型、团队和人设夹具。每种模式各用一套四成员 standard 团队，另一工作区显式禁用，子代理选择跟随父级。以会话的 skills/list、模型消息最新 skill-catalog、工具名称和说明、合成角色与记忆标号检查。执行机切换测试仅向 WorkingDirectoryService 提交临时测试标识，复原后再进行下一轮，不连接远程主机。

所有脚本只准连接自己独立配置的回环地址。用完各自执行 `python3 -B "$W/scripts/lab.py" stop cap-review/<实例名>`。不分享 HOME、数据目录、会话内容和启动日志。
