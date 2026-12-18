# XR购物空间 · 运行与复测

本项目为 Three.js 与 WebXR 制作的离线演示。交付目录中的单文件可直接运行。构建时使用 Node.js 22 或更新版本，在解包的源码目录依次运行以下命令。

```sh
npm ci
node build.cjs
node --test test-hands.mjs
```

产物为 docs/index.html，重命名也能打开。浏览器验证脚本另需 Playwright 及 Chromium。可在独立测试副本安装并执行。设置 CHROME_PATH 环境变量可以指定已安装浏览器。通过从磁盘直接打开 HTML 测试，无需服务。测试在隐藏浏览器中注入 WebXR 模拟对象，不会访问头显。

```sh
npm install --no-save playwright
npx playwright install chromium
node check/desktop.cjs
node check/xrtest.cjs
node check/filmtest.cjs
node check/repeat.cjs
```

## 两个独立场景

小店在 world 中，包括衣架、试穿、细节模型与购物面板。顶部的「商家 VR 短片」播放独立的 360° 视频。cinema 只渲染全景球、播放栏与用于选择控件的射线，隐藏播放栏后只保留影片。播放时暂停小店布局更新，屏蔽换衣、试穿、购物袋等输入，退出后保留先前的款式、试穿、尺码、旋转和开合状态。

从头显的 MR 小店播放时，在同一会话内只渲染影片场景，再切回原小店。直接选择沉浸式 VR 时，只启动影片，返回会结束 VR 会话。若影片加载失败，回到商店并提示。check/filmtest.cjs 监测应用在播放时是否渲染了商店场景，覆盖控件隐藏、正常返回、系统退出和拒绝播放。

## 入口

- app/main.js 负责选衣、转场、数字人、射线命中、开合、全景投影和双目显示。主衣与衣架缩略模型分开管理。旧衣沿弧线旋回原位，新衣从对应挂点靠近。点亮点选择局部结构，直接抓拉时先把交互射线转入服装局部坐标，再按拉头行程或开盖距离更新形变。
- app/ui.js 用可交互的三维面板表示商品卡、按钮、说明与影片控制，两眼和桌面共用命中区域。app/room.js 为开放式陈列空间，app/pointer.js 是仅用于桌面的手指提示。
- app/xr.js 在进入会话时请求可选 hand-tracking，优先取系统目标射线，必要时从腕到指尖计算射线。用拇食指中点更新拿取位置，以手腕相对四元数控制旋转。目标源消失、有效关节缺失时取消。仅支持一只手主导一次操作，两手都可以指向和记录。
- app/hands.js 按 WebXR 标准关节顺序逐帧读取，指尖间距不大于 24 mm 持续 24 ms 触发捏合，不小于 36 mm 持续 16 ms 释放。阈值为初始演示设置，需结合实机测量再调。
- app/openings.js 是为第一件夹克制作的局部演示，包含原表面裁片、补建内层、链带和拉头。app/samples.js 及 content/A.bin、B.bin 为独立对照件。human/scanfit.js 与 human/wardrobe.js 将扫描款和数字款接入同一个角色骨架。没有自动从开合前后两次扫描还原隐藏结构。
- 影片默认使用 content/film.mp4 与 cover.jpg，用户可在问号中临时导入其他全景片。若希望某一商家影片长期内置，替换上述两个文件、修改 app/ui.js 的标题作者与 credits 后再构建。影片应为单眼等距柱状投影，画面中心向前。当前共享片源，没有商户后台。
- 本项目未接入交易、付款或库存服务。购物袋仅使用本地浏览器存储。真实产品需单独完成详细尺寸、遮挡、试穿和材质一致性校验。

## 测试覆盖

已在 Windows 的隐藏 Chromium 中操作程序，验证六款切换和试穿，工装夹克拉头与胸袋直接拖动、对照滑轨、购物袋、问号、单眼全景播放及本地替换、暂停、回店和左右眼预览。手部模块 5 组测试通过。模拟 WebXR 已测试两手、左右眼独立相机、捏合、丢失、回位、试穿、开合、换款、退出、MR 透明背景分支。模拟会话采样 148 帧，核对导出文本与下载链接指向的文件内容一致。后台环境取消了自动下载，最终版本改为可查看、手动保存、复制的面板，浏览器是否允许实际保存需在目标设备确认。

运行测试后生成的 check/simulated-joints.json 完全由合成输入产生。t 为相对第一帧的毫秒数，使用 WebXR local 参考空间。每个手部对象包含 side、validCount、pinch、down、up、lost、distance、joints。关节名见 jointNames，每个关节数组依次是 x、y、z、qx、qy、qz、qw 和半径，位置与半径以米计，缺失用 null。

本轮没有进行 PICO 真机测试。未验证透视可用性、手部跟踪质量、真实抓取舒适度、设备端视频解码与帧率。双目预览没有镜片畸变或真实瞳距校准。

参考 [WebXR 会话模式](https://www.w3.org/TR/webxr/#xrsessionmode-enum)、[手部输入](https://www.w3.org/TR/webxr-hand-input-1/) 与 [MDN 会话申请说明](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession)。素材出处和许可保留在 credits 目录，演示内也能查询。

