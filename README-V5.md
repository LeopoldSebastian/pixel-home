# S1N1STER 像素桌面

桌面包含 fandazi.app、mail.app、weather.app、contact.txt、music.app、clock.app 六个入口。网站入口先展示简介，再由底部按钮在新标签页打开网站。

## 编辑内容

修改 `src/config.js` 中的站名、个人介绍、联系方式和网站简介。Gmail 与 Instagram 已按提供的信息填入。两个网站的简介是可编辑的简短初稿。`src/art.js` 绘制原创像素图标与天气壁纸，`src/style.css` 控制布局与配色。

## 本地运行

需要 Node.js。网站本身无需安装依赖。

```sh
npm run build
npm run preview
```

浏览器打开 http://localhost:4173 。编辑时可运行 `npm run dev`，修改后刷新页面。交付包中的 `dist` 已构建好，也可以直接用任意静态服务器托管。

## Cloudflare Pages

将 `dist` 文件夹上传到 Pages 的 Direct Upload 项目即可。通过 Git 部署时，构建命令填写 `npm run build`，输出目录填写 `dist`，项目根目录为本文件所在目录。

## Cloudflare Workers

已提供静态资源配置 `wrangler.jsonc`。在自己的 Cloudflare 账号中完成登录后执行下面的命令。

```sh
npm run build
npx wrangler login
npm run deploy
```

发布前可以修改 `wrangler.jsonc` 中的 `name`。此项目交付为可部署代码，尚未发布到用户的 Cloudflare 账号。

## 天气与定位

- 使用 Open-Meteo 当前天气与五日预报，城市搜索由其 Geocoding API 提供。默认地区为南京浦口，可在配置中修改。
- 用户选定城市后，壁纸自动跟随当前天气和当地昼夜。每 15 分钟刷新一次，页面隐藏时暂停自动请求。
- 支持晴天、阴天、雨天、雪天、雾天、雷雨与夜景。天气窗口内可手动预览壁纸，再选择“跟随实时天气”恢复联动。
- GPS 仅在用户点击定位按钮后请求浏览器授权，需要 HTTPS 或 localhost。查询前坐标四舍五入至约 0.01 度，仅保留在当前页面内存中。手选城市和壁纸偏好保存在当前浏览器。
- 网络错误、定位拒绝和超时会显示提示。已有天气数据保留其数据时间，便于判断是否过期。首次查询失败时显示默认夜景。
- Open-Meteo 免费接口适用于非商业使用，商业用途请按服务商当前条款配置。天气查询依赖访问者所在网络能访问该接口。

## 已完成的验证

已检查 JavaScript 语法、构建、WMO 天气代码对应的壁纸分类。浏览器中已验证两个网站简介窗口、对应访问地址、最小化与恢复、南京与东京实时天气、城市搜索、壁纸切换、Gmail 与 Instagram 链接，以及桌面和手机布局。真实 GPS 成功定位依赖用户授权和设备定位能力，尚未实测。

## 参考

视觉与桌面交互研究参考 [Lyla Huang](https://www.lylahuang.com/)。本项目使用原创代码绘制的像素资源与独立布局。

[Open-Meteo 天气文档](https://open-meteo.com/en/docs) · [城市搜索文档](https://open-meteo.com/en/docs/geocoding-api) · [Cloudflare 静态资源文档](https://developers.cloudflare.com/workers/static-assets/)

## 本地交互更新

启动时显示点击登录的视觉锁屏。底栏右侧关机键返回锁屏并暂停声音。图标可以拖动，位置保存在当前浏览器，也支持 Alt 加方向键移动。

左下角按访问者本地时间显示问候语，5 至 10 时为早上，11 至 12 时为中午，13 至 17 时为下午，其余为晚上。打开天气应用后增加当前温度与当天最高降雨概率。

音乐窗口与底栏共用一个播放器，支持循环、播放暂停、音量、进度和音频导入。默认曲目为 Yuya Matsushita 的 Mr."Broken Heart" (Instrumental)，用户提供的音频已放入 src/audio/mr-broken.mp3，所有天气均播放该曲目。

在音乐应用中可以一次导入多首音频，添加至歌单，曲目保存在当前浏览器的 IndexedDB 中，刷新后仍可使用。要在部署后为访客播放，应把音频放进 src 下并填写 config.js 中的路径，再重新构建。网易云分享链接入口会在新标签页打开官网。

窗口左上角的红、黄、绿按钮分别执行关闭、最小化和最大化或还原。底栏快捷标签可以打开应用，再次点击当前活动应用可最小化。

## 时钟与新增音乐

歌单已加入 LAUV 的 I Like Me Better 和鹿晗的微白城市，两首音频均使用用户提供的文件。原默认背景音乐保留。

clock.app 合并倒计时与闹钟。倒计时支持暂停、继续和重置，闹钟按设备本地时间设置下一次提醒。状态保存于当前浏览器，关闭应用窗口后仍在页面内计时。使用绝对截止时间，页面后台计时不会逐秒累积误差。到点弹出提醒并播放提示音。

请保持页面打开，设备休眠、浏览器暂停页面时提醒可能延迟。页面关闭期间无法发出提醒，重新进入后会提示已到期事项。

## 桌面更新

顶栏与底栏采用相同深色。倒计时新增 10、20、45、60、120 分钟快捷设置，选中后点击开始，计时中需先暂停才能改设时长。默认天气为南京浦口，首次采用新默认地区后，后续手选地区仍会保留。

桌面新增原创像素雪人，支持眨眼、走动和点击问候，开启减少动态效果后静止展示。软件图标悬停使用连续缓动。音乐支持单曲循环与顺序播放，顺序播放到歌单末尾后停止。

本地预览服务支持音频 Range 请求，可直接跳转播放进度。顶部宠物按钮可切换雪人与按用户参考图绘制的像素奶蛙，选择保存在当前浏览器。

## 奶蛙角色素材

已通过内置图像生成工具，以用户提供的两张 3D 参考图为编辑目标生成透明素材。奶蛙的站姿与互动姿势使用平滑图像显示，并配合轻微呼吸和跳跃动画。

素材文件为 `src/assets/pets/naiwa-idle.png` 和 `src/assets/pets/naiwa-greet.png`，构建时同步进入 `dist/assets/pets/`。

站姿素材使用的提示词如下。

```text
Use case: background-extraction. Edit target is the supplied standing Naiwa character image. Produce a clean high-quality transparent-background character cutout for a website companion. Preserve the EXACT smooth rounded 3D character identity, pose, large glossy dark eyes with pale olive rims, subtle friendly smile, soft creamy yellow body, tiny rounded feet and relaxed bare arms. Preserve the original soft material, shading and proportions. Remove only the white background and floor shadow. Full body fully visible centered, with modest transparent padding. Genuine RGBA alpha transparency. No donut, no props, no text, no pixel art, no outlines. This should look like the original 3D render, not a reinterpretation.
```

互动素材使用的提示词如下。

```text
Use case: background-extraction. Edit target is the supplied happy Naiwa character image. Produce a clean high-quality transparent-background character cutout for a website companion. Preserve the EXACT smooth rounded 3D character identity, open-arm happy pose, raised foot, large glossy dark eyes with pale olive rims, open smiling mouth, soft creamy yellow body. Preserve original soft material, shading and proportions. Remove only the white background and floor shadow. Full body fully visible centered with modest transparent padding. Genuine RGBA alpha transparency. No donut, no props, no text, no pixel art, no outlines. This should look like the original 3D render, not a reinterpretation.
```
