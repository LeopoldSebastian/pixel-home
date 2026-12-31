# Cloudflare 主站部署与回滚

生产域名 s1n1ster.top 已绑定 Worker `personalpage`。保留现有域名和路由，勿更新其他服务。原静态版本为 `bdcf6a01-9d48-49a9-8c6e-a121cf25cde7`。D1 数据库为 `personalpage-garden`，绑定 DB。首次迁移 0001_garden.sql 已执行。私有接口由 server/worker.js 复用原有的 Functions 处理器。其他请求交由静态资源服务处理。

## 身份与存档

- Cloudflare Access 自托管应用仅覆盖主站 api/private 和子路径，Include 使用完整 Emails 列表，仅启用一次性邮箱验证码。不要开放整个域名或邮箱后缀。前端只跳转到 /api/private/login。Worker 校验主机、JWT 签名、签发方、受众、有效期及完整邮箱白名单。私有请求绕过缓存。
- wrangler.jsonc 随私有仓库提交，使用 PUBLIC_HOST、ACCESS_ISSUER 和 ACCESS_AUD。ALLOWED_EMAILS 用 Worker Secret 设置，多地址以逗号分隔。增删用户时同步修改 Access 策略和 Secret，移除用户后撤销其会话。不得把密钥、名单、令牌或真实存档放进 dist 或封包。
- 游客只保存在本机，第一次邮箱登录可以选择迁移或使用云端。桌面电源键可退出云端会话。不要在共享设备上留下未退出的账号。

## 发布

连接 Git 仓库后，向 main 分支推送提交会触发 Workers Builds 构建和部署。


核对账号和原有部署，执行 `node --test`、`node build.mjs` 和 `npx wrangler deploy --dry-run`。首次上线前配置完整的白名单与受众。已配置好 Secret 的主站，授权后可执行 `npm run deploy`。Workers Builds 使用仓库根目录，构建命令 npm run build，部署命令 npx wrangler deploy --keep-vars。回滚时在 personalpage 的 Deployments 选择已验证版本，保留 D1 和 Access。不要在回滚时删除存档。

## 线上验收与回滚

- 无痕访问首页应直接见到 V5 启动屏，游客无需 Access。通过已邀请邮箱收一次真实 OTP，确认回跳后可选存档，未受邀地址不可进入。验证码格式、时效和邮件样式以 Cloudflare 为准。
- 两台真机分别登录同一账号，测切屏、挂起、重试、接管、退出与冷启动。换朋友账号确认隔离；检查裸私有路径、错误主机、预览域名、过期会话、非同源请求均无法读写。查看响应 no-store，核对控制台内 D1 指标和 Functions CPU。不要将令牌和完整存档复制到日志。
- 单用户替换出错时，在设置中恢复上一份备份。导入前再单独导出一份 JSON。备份只保留最近一次替换前状态，第二次替换会更新它。游客备份与原档在同一浏览器，清空浏览器数据会同时失去两份。
- 发布故障先在 personalpage 的 Deployments 回滚至原部署，保留 D1、Access 和导出文件，不删表。数据库恢复前先停相关写入并再备份。用新空库执行 `npx wrangler d1 execute 新库名 --remote --file ../garden-before.sql`，核对表、迁移记录、账号数和版本，先在隔离环境复验。获授权后重新绑定对应库并部署。恢复会丢失导出时点以后的增量，切换前需明确核对。

## 个人使用的额度估算

- 仍以 [Pages Functions 计费](https://developers.cloudflare.com/pages/functions/pricing/) 和 [D1 价格表](https://developers.cloudflare.com/d1/platform/pricing/) 为准。查询时 Workers Free 与 Pages Functions 共用每日 100000 请求；D1 每日 500 万行读、10 万行写，合计存储 5 GB。其他项目也可能占用额度。Open-Meteo 仅按[非商业免费条款](https://open-meteo.com/en/terms)使用。
- 静态访客不调用私有函数，已退出网站无保活。一个已登录页面即使窗口最小化仍在计时，每分钟确认一次。8 小时约 480 次，全天 1440 次，另加登录、聚焦、操作与重试。多个标签请求分别计数。心跳以主键查 1 个存档及最多 1 条回执，通常更新 1 行。成功的关键写入另增 1 行回执。两表均用 WITHOUT ROWID 主键，无额外二级索引。快照随明细增长，备份也占空间，回执会持续累积。
- 以 5 人各 8 小时、各 100 次操作、各 1 个页面估算，每日约 2900 次请求、约 5800 次主键查找、约 3400 行写入，另计登录与重试。实际计费行数需看 D1 指标。未启用 R2、Turnstile、付费邮件或常驻服务。目标是零新增月费，未核实账号当前账单和共享额度，不能保证无费用。
