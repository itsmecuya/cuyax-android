<p align="center">
  <img src="../assets/cuyax-icon.svg" width="128" alt="CUYAX black and pink icon">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>随时随地，轻松下载。</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/版本-1.0.0-ff4fa3?style=flat-square" alt="版本 1.0.0">
  <img src="https://img.shields.io/badge/Android-Downloader-17121a?style=flat-square" alt="Android 下载器">
  <a href="https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d"><img src="https://img.shields.io/badge/WhatsApp-ITSME.CUYA-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="ITSME.CUYA 频道"></a>
</p>

CUYAX 是一款 Android 媒体下载应用，可将受支持平台上的视频、照片和音频直接保存到设备。应用提供下载管理和媒体工具，采用深色界面与粉色点缀。

## 截图

<p align="center">
  <img src="../assets/1.webp" width="24%" alt="CUYAX 截图 1">
  <img src="../assets/2.webp" width="24%" alt="CUYAX 截图 2">
  <img src="../assets/3.webp" width="24%" alt="CUYAX 截图 3">
  <img src="../assets/4.webp" width="24%" alt="CUYAX 截图 4">
</p>

## 安装

公开版本正在准备中，目前尚未发布官方安装包。

正式发布后，经过验证的 APK 将通过 [CUYAX Releases](https://github.com/itsme-cuya/CUYAX/releases) 提供。

## 项目信息

- 产品：**CUYAX**
- 当前版本：**1.0.0**
- Android 应用 ID：`com.cuyax.app`
- 项目主页：[itsme-cuya/CUYAX](https://github.com/itsme-cuya/CUYAX)
- 公告与更新：[WhatsApp 频道 ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- 问题反馈：[WhatsApp 支持](https://wa.me/628172300004)

## 从源码构建

要求：Node.js 22、JDK 21、Android SDK 和 Android 平台构建工具。

```bash
npm ci
npm test
npx cap sync android
cd android
./gradlew assembleDebug
```

Debug APK 输出目录为 `android/app/build/outputs/apk/debug/`。

## 许可证

本发行版本包含依据 GNU General Public License v3.0 分发的组件。请查看 [LICENSE](../LICENSE) 及适用的第三方组件声明。
