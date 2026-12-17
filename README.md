# Koodo Reader像素字体修复

[![版本 1.2.1](https://img.shields.io/badge/版本-1.2.1-2563eb)](koodo-reader-pixel-font-fix.user.js) [![适用平台：Koodo Reader 网页版](https://img.shields.io/badge/适用平台-Koodo%20Reader%20网页版-0f766e)](https://web.koodoreader.com/) [![许可证：MIT](https://img.shields.io/badge/许可证-MIT-64748b)](LICENSE)

让 [Koodo Reader 网页版](https://web.koodoreader.com/) 的正文字号从 **1 px** 起调。如果你用的是 12 px 像素字体，现在可以直接选到它的原生字号。遇到同一行里有些字清晰、有些字发虚，还可以单独开启**像素字体修复**。

## 安装与使用

1. 在浏览器中安装 [篡改猴（Tampermonkey）](https://www.tampermonkey.net/)。
2. 点击 [安装 Koodo Reader像素字体修复](https://raw.githubusercontent.com/Cyancat000/koodo-reader-pixel-font-fix/main/koodo-reader-pixel-font-fix.user.js)，在篡改猴弹出的页面中确认安装。
3. 刷新 Koodo Reader 网页，打开一本书，在阅读设置中把正文字号调到你想要的大小。原有的字号滑块和输入框都可以继续使用。

### 如果个别字仍然发虚

在阅读页面点击浏览器工具栏中的篡改猴图标，选择 **像素字体修复：已关闭（点击开启）**。再点一次即可恢复原来的排版。

有些书为了让每行左右对齐，会把行尾剩余的空间分摊到字间。这样一来，部分字可能落在两个像素之间，改变窗口宽度后，发虚的字也会跟着变。开启修复后，浏览器不再为对齐行尾而拉开字距，右边缘可能不再齐平。

开关默认关闭，切换后立即生效。浏览器会记住你的选择，所有书籍共用同一设置。只想调小字号的话，保持关闭即可。

## 阅读效果对比

*演示文本:凑佳苗《告白》 演示字体: [ZLabs-RoundPix-12px](https://github.com/Astro-2539/ZLabs-RoundPix-12px)。字体需另行安装。*

建议点击图片查看原图，按 **100%** 比例对比第二、三张的笔画边缘。缩放图片也会让像素字看起来发虚。

| ① 未安装脚本 |
| :---: |
| ① 未安装脚本 |
| [![未安装脚本时的阅读效果](screenshots/01.png)](screenshots/01.png) |
| 最小字号为 13 px |
| ② 解除字号限制 |
|  [![解除字号限制并使用 12 px 字号](screenshots/02.png)](screenshots/02.png) |
| 调至 12 px，个别字仍发虚 |
| ③ 开启像素字体修复 |
| [![保持 12 px 并开启像素字体修复](screenshots/03.png)](screenshots/03.png) |
| 保持 12 px，字距均匀，笔画更清晰 |

## 许可

脚本采用 [MIT 许可证](LICENSE)。截图中的书籍文字和示例字体归各自权利人所有，不属于本项目的 MIT 授权范围。
