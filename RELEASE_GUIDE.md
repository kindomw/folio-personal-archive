# 个人归档室 · Folio 桌面版云端打包指南

本项目已完整配置 **Tauri v2** + **GitHub Actions 云端自动构建**，无需在本机安装 Rust 或 Visual Studio，即可同时产出约 10MB 左右的 **Windows `.exe`** 与 **macOS `.dmg`** 安装包并生成直接下载链接。

## 3 步获取全平台下载链接

### 第一步：在 GitHub 新建一个仓库
1. 打开 https://github.com/new
2. 仓库名填 `folio-personal-archive`（公开 Public 或私有 Private 均可；如想直接把下载链接发给朋友免登录下载，建议选 **Public**）。
3. 点击 **Create repository**（不要勾选 README 或 .gitignore，因为本地已经配置好了）。

### 第二步：将本地代码推送到 GitHub
在 `D:\Antigravity\creative-workbench` 目录下打开终端，执行（把 `<你的GitHub用户名>` 换成你自己的）：

```powershell
git remote add origin https://github.com/<你的GitHub用户名>/folio-personal-archive.git
git push -u origin main
```

### 第三步：一键触发云端打包（两种方式任选其一）
- **方式 A（网页点一下按钮，最简单）**：
  1. 打开你的 GitHub 仓库 → 点击顶部 **Actions** 标签页。
  2. 左侧点击 **「打包桌面安装包（Windows & macOS）」**。
  3. 点击右侧 **Run workflow** 按钮（默认版本 `v0.1.0`），等待约 5–8 分钟。
- **方式 B（命令行打标签自动触发）**：
  ```powershell
  git tag v0.1.0
  git push origin v0.1.0
  ```

### 获取下载链接发给朋友
构建完成后，点击仓库右侧的 **Releases**，即可看到刚刚自动生成的 **「个人归档室 · Folio v0.1.0」**：
- `个人归档室_0.1.0_x64-setup.exe`（Windows 安装包）
- `个人归档室_0.1.0_aarch64.dmg`（Mac M 芯片安装包）
- `个人归档室_0.1.0_x64.dmg`（Mac Intel 芯片安装包）

右键复制任意文件链接（或下载后上传到飞书 / 夸克 / 蓝奏云）即可直接发给朋友内测！
