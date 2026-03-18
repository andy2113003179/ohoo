# 桌面悬浮窗宠物 (Ohou)

Electron 桌面宠物：悬浮窗 + 设置窗口 + 系统托盘，支持换皮肤、换音效、本地存储与点击动画。

## 功能

- **悬浮窗**：启动时在**屏幕右下角**；无边框、透明、置顶；任意位置按住拖动可移动；点击角色播放音效，并从宠物位置**过渡到屏幕中央**的 GIF 动画（约 2 秒）
- **设置窗口**：选择角色皮肤、选择点击音效；通过托盘左键或右键「打开设置」打开
- **系统托盘**：左键打开设置，右键菜单「打开设置」「退出」
- **本地存储**：角色与音效选择保存在用户数据目录，下次启动自动恢复

## 使用

1. **安装依赖**
   - 正常网络：`npm install`
   - 若出现 `ETIMEDOUT` 或 404，请用国内镜像再安装：
     - **PowerShell**：先执行  
       `$env:ELECTRON_MIRROR="https://cdn.npmmirror.com/binaries/electron/"`  
       再执行 `npm install`
     - **CMD**：执行 `npm run install:cn`
     - 仍失败可删掉 `node_modules` 和 `package-lock.json` 后重试
2. 在 `assets/characters/` 放入**角色皮肤**（如 `default.png`），用于悬浮窗上显示
3. 在 `assets/effect/` 放入**点击飞向中央的 GIF**（如 `default.gif`），与角色名一致；若没有则用 characters 里的图
4. 在 `assets/sounds/` 放入音效（如 `ohh.mp3`）
5. 可选：在 `assets/` 下放 `tray-icon.png` 作为托盘图标
6. 运行：`npm start`

## 打包（单 exe，方便分享、双击即用）

执行 `npm run dist:one`，会在 `dist/` 下生成一个 **桌面宠物 1.0.0.exe**，直接发给别人双击即可运行。

**打包时会从 GitHub 下载 NSIS 等工具。若报错连接超时 / 404，需要让终端走代理：**

1. **确认代理端口**（如 Clash / V2Ray 一般为 `7890` 或 `10809`）。
2. **在当前终端设置代理后再打包**：
   - **CMD**：  
     `set HTTP_PROXY=http://127.0.0.1:7890`  
     `set HTTPS_PROXY=http://127.0.0.1:7890`  
     然后执行 `npm run dist:one`  
     （端口 `7890` 改成你自己的代理端口）
   - **PowerShell**：  
     `$env:HTTP_PROXY="http://127.0.0.1:7890"; $env:HTTPS_PROXY="http://127.0.0.1:7890"; npm run dist:one`
3. 也可在系统环境变量里永久设置 `HTTP_PROXY`、`HTTPS_PROXY`，之后新开终端直接执行 `npm run dist:one` 即可。

其他：`npm run pack` 仅输出目录（调试用）；`npm run dist` 标准打包。

## 目录结构

```
ohou/
├── main.js              # 主进程：窗口、托盘、IPC、存储
├── preload.js           # 悬浮窗预加载
├── preload-settings.js  # 设置页预加载
├── index.html           # 悬浮窗页面
├── float.css
├── renderer.js          # 悬浮窗逻辑（拖动、点击、音效、动画）
├── settings.html
├── settings.css
├── settings.js          # 设置页逻辑（皮肤、音效列表、IPC）
└── assets/
    ├── tray-icon.png    # 可选托盘图标
    ├── characters/      # 角色皮肤（悬浮窗显示）
    ├── effect/          # 点击飞向中央的 GIF（如 default.gif）
    └── sounds/          # 音效文件
```

拖动：整窗任意位置按住并移动即可拖动；未移动即松开视为点击，播放音效。
