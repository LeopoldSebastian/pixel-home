# Pixel Garden 本地测试报告

## V1.3.0 之后的本地改版

本轮覆盖新版钟表、电源菜单和花园交互。[完整记录](evidence/desktop-update.txt)包含 30 项 Node 测试、14 组浏览器脚本和本地 D1 结果。历史版本的上线记录不代表这份改版已发布。

| 场景 | 验收结果 |
| --- | --- |
| [晨光](evidence/watch-day-desktop.png) · [晚霞](evidence/watch-dusk-desktop.png) | 浏览器设为洛杉矶时区。北京时间跨分钟更新，切换秒数正常。休眠从北京时间 12 月 28 日 10:59 跳到 29 日 10:59，修复前仍显示周一，修复后显示周二。仅查看时间不会建花园档。 |
| [全屏桌面](evidence/watch-full-desktop.png) · [手机](evidence/watch-full-phone.png) | 桌面测试原生全屏，手机模拟禁用原生接口后验证页内全屏。控制栏闲置后隐藏，可再次唤出。缩放、旋转、暂停与恢复后，花园和钟表读数一致，完成专注后进入休息，刷新仍保留进度。 |
| [电源](evidence/power-desktop.png) · [休眠](evidence/sleep-phone.png) · [注销](evidence/logout-phone.png) | 休眠保留窗口。模拟经过 80 秒后唤醒，专注仍剩 24:37，普通倒计时提醒出现。取消注销返回原窗口，确认注销回登录页，游客存档保留。 |
| [旧版横屏](evidence/original-landscape.png) · [新版横屏](evidence/updated-landscape.png) | 1280×720、390×844、375×667、320×568、844×390 和 667×375 下逐一检查九个图标中心的点击目标，转回竖屏也通过。 |
| [空盆](evidence/seed-empty-phone.png) · [选种](evidence/seed-shop-phone.png) · [任务栏](evidence/focus-task-phone.png) | 从 6 号空位购买，先放入背包再种下，最终位置为 6 号。差价提示与存档状态可同时查看。最小化后能从任务栏返回专注。 |

本轮使用 Node 24.24.0 和 Chromium 151 无头浏览器。临时测试副本使用环境提供的 Playwright 1.62.1，仅将指定 Chrome 渠道的启动选项改为默认 Chromium。项目保留锁文件和原测试启动配置。移动端使用触屏仿真，云端使用本地模拟。未连接生产数据库、实际邮箱或 Access。

## 历史版本的测试环境

Node v24.24.0、Google Chrome 无头浏览器、Playwright、Wrangler 4.177.0、Miniflare 本地 D1、Node SQLite。各轮测试范围见下文。

## V1.2.7 桌面拖拽

- [Chrome 拖拽记录](evidence/desktop-drag.txt)。强制释放指针捕获并改变视口宽度，18 个采样点最大偏差 0 CSS 像素。模拟窗口失焦、滑行中再次抓取、静止松手均通过。
- [鼠标与触屏](evidence/controls.txt)最大偏差 0.02 CSS 像素。[七宠物跨场景](evidence/pets.txt)首次并行测试中手机回桌面长按命中奶蛙，预期橘猫。单独复跑通过，未确定首次误命中原因。
- 本轮检查 src、functions、server、tests 下 42 个 JS / MJS 文件。

## V1.2.6 复测

- [桌面截图](evidence/beijing.png)与[自动化记录](evidence/beijing.txt)。桌面、快捷栏和无障碍名称一致，已去除 .app。546、390、1440 像素视口均验证北京时间标签小于问候语，问候语小于时间数字。

- [底座同座截图](evidence/playing.png) · [空底座截图](evidence/perch.png) · [交互测试](evidence/roam.txt)。桌面鼠标拖动、空地落点、同座时打开盆栽、浇水和换盆后再移回。通过加速时钟与固定随机数覆盖入睡、醒来、桌面走动、温室访问与离开。
- [546 像素宽预览](evidence/wall-546.png) · [手机两枚勋章](evidence/wall-phone.png) · [手机满园](evidence/dense-phone.png)。用测试存档核对解锁数量、点击勋章进入已解锁分类，以及 48 盆和 7 只宠物同时显示时六个按钮的中心点命中。
- [桌面专注](evidence/focus-window.png) · [手机专注](evidence/focus-touch.png)。验证加减按钮同排、自定倒计时和正计时同排等宽、调整时长、启动倒计时、暂停和恢复。310 × 340 窗口确认无内容滚动。
- 此轮本地测试未连接生产数据库。未改动后端、奖励或成长数值。手机为 Chrome 触屏仿真。

## V1.2.5 复测

- [电脑右键](evidence/pet-card-desktop.png)和[手机长按](evidence/affection-phone.png)均可查看进度和喂食。测试桌面投喂增加 3 点、跨窗口拖动不增加好感、花园查看数值、Esc 关闭菜单保留花园、摸摸增加 1 点。悬停不再弹窗。[伙伴测试](evidence/pets.txt)
- [北京时间测试](evidence/beijing.txt) 模拟洛杉矶系统时区，在 546 × 744 窗口中验证北京时间从 10:59 到 11:00，问候由早上好切换为中午好。[模拟时间截图](evidence/beijing.png)
- [伙伴页](evidence/awards.txt)和[花园回归](evidence/interaction.txt)使用临时浏览器存档。手机为触屏仿真。旧版本悬停说明仅作历史记录。

## V1.2.4 复测

- [成就与伙伴测试](evidence/awards.txt) 覆盖桌面图标拖动后不误开、单击打开、手机轻触打开、六种徽章图案、灰色滤镜、分类筛选、投喂扣款和七只伙伴的好感度变化。核算扣款时抵消测试期间自动增加的基础金币。
- [部分解锁](evidence/awards-desktop.png) · [全部解锁](evidence/earned-desktop.png) · [伙伴投喂](evidence/feeding-desktop.png) · [手机成就](evidence/awards-phone.png) · [手机伙伴](evidence/feeding-phone.png)。徽章截图使用临时测试存档。310 × 340 窗口检查无横向溢出，长列表纵向滚动。
- 原有的浏览器用例已改用桌面单击 Garden 图标。后端、奖励数值和部署配置保持不变。

## V1.2.3 复测

- [商店和背包交互记录](evidence/inventory.txt) 覆盖七个分类、空背包引导、种子购买、肥料、盲盒、彩灯、设备购买、扩建、补货跳转、加速、种植与固定挂件。使用临时游客档。盲盒结果随机。
- [商店](evidence/store-desktop.png) · [用品](evidence/supplies-desktop.png) · [设备](evidence/devices-desktop.png) · [手机背包](evidence/bag-phone.png) · [物资](evidence/resources-phone.png) · [挂件](evidence/pins-phone.png) · [统计](evidence/metrics-phone.png)。310 × 340 小窗口验证无横向溢出，长列表在面板内上下滚动。[窄窗设备](evidence/compact-devices-desktop.png)
- [花盆背光](evidence/gold-desktop.png) 与 [手机效果](evidence/gold-phone.png)。比较开启重点前后 252 个盆沿和盆身像素的 RGBA 值，全部相同。外侧采样有光，取消后恢复透明。
- [浏览器回归](evidence/browser.txt) 与 [操作回归](evidence/controls.txt) 覆盖 48 盆、桌面和手机仿真、存档、同步重试和花盆交互。未连接生产环境。本轮没有修改后端或部署配置。

## V1.2.2 复测

- [桌面](evidence/gold-desktop.png)与[手机仿真](evidence/gold-phone.png)验证重点花盆的局部柔光，取消重点后光晕像素恢复透明。满园时验证重点花盆没有星标。浏览器操作和满园回归通过。
- tests/rail.test.js 验证六组窗口尺寸与六档盆位组合，底座后端与栏杆保持间距。另复测换盆、落点高亮、占用回退。以下旧版记录保留原测试范围。

## V1.2.1 复测

- tests/portraits.mjs 对比左右耳像素变化，独立抖耳通过。[待机、招呼与休息](evidence/portraits.png)。好感度设为 600 毫秒，测试确认第 350 毫秒仍隐藏，随后 500 毫秒内显示，移开即消失。
- [鼠标](evidence/drop.png)和[触屏仿真](evidence/drop-phone.png)均在松手前标出 3 号目标并成功移入。鼠标另测切换目标、前端尖角、移出复原、已占用不高亮和延迟保存。48 盆回归通过。
- 本次沿用上一版未改动的云端函数与 D1 测试记录。

## V1.2 复测

- [伙伴测试](evidence/pets.txt) 通过。覆盖旧档升级、七只同屏、双向拖动、[好感度菜单](evidence/affection.png)与挂件关闭后保留植物。[电脑](evidence/team-desktop.png) · [手机仿真](evidence/team-phone.png) · [窗口关闭键](evidence/widget-hover.png)
- [换盆测试](evidence/motion.txt) 将游客保存延迟 650 毫秒。松手距目标 16.55 像素，26 帧内未超出该距离，最终偏差为 0。目标已占用时回退通过。
- [操作回归](evidence/controls.txt) 中原有两只宠物的拖动最大偏差为 0.02 CSS 像素。

## V1.1 界面复测

新增 tests/controls.mjs，使用 Chrome 鼠标及 CDP 触摸输入。测试档同时启用两只宠物，包含爱心装饰。分别检测桌面与温室内宠物拖动途中 3 个采样点，要求宠物相对按下点偏差小于 3 CSS 像素。验证菜单八个图标、打开花园、运行标识、Esc 关闭菜单、浇水器光标、倾倒动效、单次浇水、盆栽卡片、固定、专注加减与暂停继续，以及历史记录返回。540×465 窗口和 390×844 手机仿真均通过。另在 310×340 窗口检查盆栽、专注选择页无内容滚动。满园回归测了盛开卡片和收藏按钮。长列表仍允许在面板内滚动。

| 场景 | 窗口 | 触屏仿真 |
|---|---|---|
| 开始菜单 | [电脑](evidence/launcher-desktop.png) | [手机](evidence/launcher-phone.png) |
| 窗口适配 | [温室](evidence/fit-window.png) | [温室](evidence/fit-touch.png) |
| 浇水 | [倾倒](evidence/pour-window.png) | [倾倒](evidence/pour-touch.png) |
| 盆栽 | [幼苗](evidence/plant-window.png) · [盛开](evidence/mature-desktop.png) | [幼苗](evidence/plant-touch.png) · [盛开](evidence/mature-phone.png) |
| 专注 | [模式](evidence/focus-window.png) · [计时](evidence/running-window.png) | [模式](evidence/focus-touch.png) · [计时](evidence/running-touch.png) |

## 验收逐项结果

| # | 文档用例 | 结果 | 证据与边界 |
|---|---|---|---|
| 1 | 首访游客、6 盆、种植刷新 | 本地通过 | 桌面单击、手机单点；种下第二株，刷新后仍存在。原天气、音乐、时钟、关于我和 profile 窗口可开关 |
| 2 | 挂件浇水、同株与宠物 | 本地通过 | 固定第二株，最小化后直接浇水，进入再刷新，浇水计数为 1。七只宠物跟随窗口时温室内共七个节点，隐藏小雪人可用 |
| 3 | 普通 10 分钟 + 专注 25 分钟 | 模拟时钟通过 | 6 盆各增长 85 有效分钟，阳光消耗 85、结余 0，基础金币 60，番茄额外 20。此用例未触发登录奖。无加成普通种子专注 2399 秒仍在开花，2400 秒盛开 |
| 4 | 同账号并行与重复购买 | 本地通过，线上未验证 | 两个模拟客户端并发十分钟，基础金币共 10。Miniflare D1 对同一购买并发请求返回 200 和 409，重复请求返回 200，余额从 10 到 2，仅增加一袋 8 金币种子 |
| 5 | 关窗口仍计时、退出 30 天 | 核心模拟通过 | 窗口关闭不会注销存档心跳。模拟在线 180 秒可结算，181 秒无确认不追算。30 天跳时未补发进度、水肥、好感、专注与金币，重新上线当天另有登录奖励。未做 30 天实等 |
| 6 | 6 盆扩至 12 盆 | 通过 | 不足 500 时抛错且状态不变，余额 500 扣至 0，原盆内容和位置保留。继续扩至 48 盆，满园不丢种子 |
| 7 | 跨设备、好友隔离及无效凭证 | 本地部分通过，真实 Access 未验证 | 桌面与手机两个独立浏览器环境通过本机测试传输读取同一份 SQLite 存档；另一账号读不到该数据。临时签名 JWT 通过，错误受众及过期令牌被拒。没有真实邮箱和跨域登录测试 |
| 8 | 迁入、两份存档、取消与重试 | 本地通过 | 本机界面执行迁入、保留云端及取消，取消前后数据库版本一致。服务端替换前自动备份，非法引用拒绝，重试不重复扣款。游客 JSON 导出、修改、导入、恢复上一版均通过 |
| 9 | 网络、天气和损坏存档 | 本地通过 | 故意断开购买请求，显示待同步，恢复网络后只入袋一次。拦截天气请求后显示降级提示。写入损坏 JSON 后原文保留，旧桌面应用可用 |
| 10 | 手机、窄窗口、满园 | Chrome 仿真通过 | 1440×900、1366×880、390×844、375×812；缩至宽度小于 450、最大化还原、桌面全屏切换、长按 410ms 触屏移动、鼠标拖动、直接点选第 48 盆。满园由专用测试档构造。未做实机帧率及电量测试 |

## 其他检查

- 原包无测试脚本。解包后运行原构建、七份 JS 语法检查、源码与 V5 Pages 包逐文件核对，全部一致。项目初始 main 无提交，无远端，工作目录为空。对比完成后的 src，V5 中 index.html、app.js、art.js、pet.js、style.css 有变更。
- 最终静态构建通过，src 与 dist 内容一致。src、functions、server、tests 共 41 个 JS / MJS 文件通过 node --check。Wrangler Pages Functions 独立编译通过。
- [14 项自动化结果](evidence/tests.txt) 全通过，含设备、宠物、暂停、休息、变异、阶段、连续天数、成就、过期凭证、余额、冲突与恢复。[本地 D1 记录](evidence/d1.txt) 和 [浏览器输出](evidence/browser.txt) 保留。浏览器输出中 false/true 为桌面/移动标记，空数组为未捕获前端错误列表。
- 浏览器测试使用测试脚本中的本地 HTTP 拦截接入 SQLite，实际 Pages Functions 的在线 Access、JWKS 轮换及 D1 边缘运行时间未验证。测试身份不在 dist 或 Functions 内。测试期间发现并修复窗口隐藏监听循环、初始宠物未选中、损坏存档初始化和天气失败模拟匹配问题，最终复测通过。

## 截图索引

| 场景 | 电脑 | 手机 |
|---|---|---|
| V5 基线 | [桌面](evidence/before-desktop.png) | [竖屏](evidence/before-phone.png) |
| 新桌面 | [Garden 入口](evidence/home-desktop.png) | [入口](evidence/home-phone.png) |
| 初始花园 | [6 盆](evidence/garden-desktop.png) | [6 盆](evidence/garden-phone.png) |
| 测试存档 | [48 盆](evidence/full-desktop.png) | [48 盆](evidence/full-phone.png) |

另附[窄窗口](evidence/narrow.png)。V1.1 满园截图一次显示 48 盆。

## 剩余事项与已知限制

1. 按 DEPLOY.md 核定真实项目、绑定域名和 Cloudflare 账户额度。待授权后再配置隔离环境，验证 Access 邮箱收信、登录、拒绝、过期、退出、跨设备并发、数据库回滚，再决定是否上线。
2. 真机验收 iOS Safari 和 Android 的安全区、长按、浏览器全屏限制、锁屏恢复和网络切换。实际设备休眠或异常关站无法始终收到退出事件。180 秒内未上报的短间隔可能按在线计入；超时冻结，最后未确认部分可能丢失。
3. 同步只保证服务端已确认的收益。断网保存当前未确认操作；恢复前后续操作需按提示重试。版本冲突时刷新并提示重新操作，旧操作不会自动覆盖新档。个人 JSON 导入允许合法格式的自用改档，不能用于防作弊排行。
4. 只保留最近 1000 条专注明细，汇总持续保留。每日统计按建档时 UTC 偏移，跨时区出行和夏令时不会自动更换统计日界线。游客存储需要支持 Web Locks 的安全上下文和可写浏览器存储。登录后昵称、头像、宠物、天气城市和动画偏好随花园存档；窗口位置和挂件拖动位置留在设备界面，挂件位置刷新后复位。
5. V5 旧窗口完成开关回归，未逐首验证播放、闹钟跨夜或第三方站点可用性。天气实测曾返回上海数据，正式降级测试使用拦截失败。未开展所有天气和季节的长时间观测。

## V1.3.0 主站上线
- [开机页测试](evidence/boot.txt)、[迁移回归](evidence/boot-regression.txt)、[线上游客](evidence/live-guest.txt)。本地单测 15 项通过，生产环境已部署，早期版本的未上线说明仅作历史记录。
- Worker personalpage 版本 22897f07-918d-4ebf-b8ac-7a06c5cc7da1。Access 保护主域名 api/private 和下级路径。真实邮件收取及两台设备同步尚未由账号持有人验收。
