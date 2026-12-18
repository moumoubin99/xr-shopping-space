# XR购物空间 · Android Spatial 0.1.0

面向 PICO 的空间应用。程序包名为 `cn.xrshopping.fittingroom`，版本名为 `0.1.0`。原生窗口使用 Kotlin 和 PICO Android Spatial SDK，服装展示由 Three.js 渲染。

## 评审操作

1. 进入主窗口，选中上方任一款服装，点「试穿」。拖动左下方的数字人查看背面。
2. 打开「独立选款窗」，把目录放在主窗口旁边。选择另一款，观察主窗衣架上的换款动画。点「加入购物袋」后，目录中的件数也会变化。
3. 选中山野工装夹克，再选一次进入近看。点亮点切换到拉链或魔术贴，拖动拉头或口袋盖，也可以拖动滑轨对照右边的局部结构。
4. 在主窗顶部选择商家 VR 短片。店内服装与数字人隐藏，拖动环顾实拍瀑布。返回小店后，刚才的衣服和开合状态保留。
5. 可选择「放大窗口」或「还原窗口」改变主窗大小，使用系统窗口控件关闭。购物袋只保存在本机。应用没有交易、付款或用户登录流程。

## 从本仓库构建

仓库根目录是一个完整的 Gradle 工程。使用 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0，设置好 `ANDROID_HOME` 后，在根目录运行下列命令。

```sh
./gradlew :app:assembleRelease
```

Windows 可用 `gradlew.bat :app:assembleRelease`。Gradle Wrapper 8.13、Android Gradle Plugin 8.13.2、Kotlin 2.1.20、PICO Spatial BOM 6.3.4。首次构建需从公开 Maven 仓库获取依赖。发布构建产物位于 `app/build/outputs/apk/release/`，供发布平台签名。仓库不含签名私钥。本地开发安装可使用 `:app:assembleDebug` 生成开发签名包。

`docs/index.html` 是预先构建的单文件体验，直接作为应用资产打包。Android 构建过程不需要 Node。修改购物内容后，请先按 [Web 构建说明](DEVELOPMENT.md) 更新它。应用的 WebView 仅在本地响应约定的 HTTPS 页面地址，选款窗调用同一页面提供的操作接口。

## 验证范围

选款、购物袋、试穿、开合与实景影片已在桌面浏览器验证，并用合成双手输入和模拟 WebXR 会话测试手势及退出路径。网页的手部关节追踪、MR 透视和沉浸视频取决于设备 WebXR 支持与授权。未在 PICO 真机上验证双窗口、手部识别、透视、视频解码、性能与长时间稳定性。数字人仅用于观察外观，不能判断合身程度。

本项目借助 Codex 和 PICO CLI 实现空间窗口、组织交互逻辑、生成分层启动图标并检查发布材料。素材来自实物扫描和可复用的数字资产，详见 [素材与许可](credits/ABOUT.md)。
