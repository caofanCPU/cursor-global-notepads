# D8ger NOTEPADS

> **恢复 Cursor 原生 Notepad 侧边栏体验**  
> 独立、轻量、全局、可嵌套、永久保存路径

---

## 背景

Cursor 曾内置一个极简实用的 **全局 Notepad 侧边栏**，可快速记录灵感、TODO、API 文档等。  
但在新版本中被移除，留下了大量用户的使用空白。

**D8ger NOTEPADS** 完全复刻并优化了原生体验，专为 Cursor 用户打造。

---

## 特性

| 功能 | 说明 |
|------|------|
| **独立侧边栏** | 与 Explorer、Outline 并列 |
| **全局路径** | 设置一次，永久记住 |
| **支持嵌套文件夹** | 自由组织笔记结构 |
| **右键删除** | `.md` 文件右键即删 |
| **极简菜单** | `Refresh` `New Note` `...` → `Set Folder` |
| **零配置启动** | 安装即用，无需额外设置 |


## 安装方式

### 方法 1：从 `.vsix` 安装（推荐）

1. 下载最新版本：[`cursor-global-notepads-1.0.0.vsix`](https://github.com/caofanCPU/cursor-global-notepads/releases/latest)
2. 打开 Cursor
3. 按下 `Cmd + Shift + P`
4. 输入并选择：`Extensions: Install from VSIX...`
5. 选择下载的 `.vsix` 文件
6. 重启 Cursor

### 方法 2：本地打包安装

```bash
git clone https://github.com/caofanCPU/cursor-global-notepads.git
cd cursor-global-notepads
# pnpm install -g vsce 
pnpm install
pnpm run compile
# 确保已安装vsce打包工具
vsce package
```

## 使用方法
> **首次安装自动使用 Cursor 原生目录 `~/.cursor/notepads`**  
1. 打开 `D8ger NOTEPADS` 侧边栏
2.  点击 `...` → `Set Folder`
3. 选择你的笔记文件夹（如 ~/Notes）

> 路径会 自动永久保存，下次打开 Cursor 仍在。

## 命令说明
1. `New Note`，创建新 `.md` 文件
2. `Refresh`，刷新文件列表
3. `Set Folder`，设置/更换笔记目录
4. 右键 `.md` 文件删除文件
