# 项目书架 2.0.0 · 收录核验材料

供社区维护者核对安装来源、功能与验证范围。本页为作者材料，不代表市场审核结论。

> 本页为 **2.0.0** 收录时的核验留档。**2.1.0** 的界面与交互调整见 [更新记录](../CHANGELOG.md)，最新验证记录见 [README](../README.md#开发与验证)。

## 固定安装来源

| 项目 | 值 |
| --- | --- |
| 包名 / 版本 | `dsh-project-bookshelf` / `2.0.0` |
| 固定源码提交 | [`60571c8428c1dd4af1f54bc3aa69e7f9e3218d7e`](https://github.com/zhishengplus/dsh-project-bookshelf/tree/60571c8428c1dd4af1f54bc3aa69e7f9e3218d7e) |
| 安装目录 | 仓库根目录 |
| 预构建发行包 | `dsh-project-bookshelf-2.0.0.tgz`（发布后附于对应 Release） |
| 大小 / SHA-256 | 44,713 字节 / `938f9a4866190c0ce37c75c35fcb4cece3633c4e43abd69c685ce593cbc57357` |
| 宿主声明 | `engines.dsh: ^0.3.0-rc.2` |
| 许可证 | [MIT](../LICENSE) |

根目录已含清单、`cordis.patch.yml`、预构建 `client.js` 和 `index.js`，无需用户构建或修改 DSH 安装文件。

## 功能与实现对应

| 能力 | 实现位置 |
| --- | --- |
| 使用用户自己的项目、会话 | [src/client.jsx](../src/client.jsx) 读取宿主 `useWorkspaces`、`useSessions`、`useSessionStatus`；[src/library.mjs](../src/library.mjs) 投影现有记录，不创建演示书目 |
| 常驻书目与章节目录 | 每个项目一行（小书脊、名称、时间、分类/会话数/归档数）；展开卡片列会话、状态、置顶、归档与更多；[src/shelf.module.css](../src/shelf.module.css) |
| 封面与装帧 | [src/ProjectCover.tsx](../src/ProjectCover.tsx)；12 种布色与 12 枚印记；[src/icons.tsx](../src/icons.tsx) 自带图标与印记；[src/library.mjs](../src/library.mjs) 的 `coverText` 统一侧栏、封面墙与设置预览的文案 |
| 项目设置编辑器 | [src/project-appearance.tsx](../src/project-appearance.tsx)，自有弹窗层 [src/Modal.tsx](../src/Modal.tsx)；名称写回工作区标题，封面属性沿用 1.x 本地存储键 |
| 封面墙 | 分类筛选、搜索、清除筛选、回车进入、右键菜单；[src/client.jsx](../src/client.jsx)、[src/overlays.module.css](../src/overlays.module.css) |
| 搜索面板 | 项目、会话标题与宿主对话正文索引；`/` 快捷键（不抢输入框/终端/编辑区）、↑↓/Enter/Esc、combobox/listbox 键盘语义 |
| 项目与会话菜单 | [src/project-menu.mjs](../src/project-menu.mjs) 捕获项目目标并结合宿主权限与原生“在文件夹显示”“归档全部会话”；会话沿用宿主原生菜单与重命名弹窗 |
| 生命周期 | 置顶（`dsh.project-bookshelf.prefs.v2`）、归档/恢复（宿主状态）、添加项目（系统选择器或内置文件夹浏览器）、移除项目（仅 `ctx.workspaces.delete`） |
| 实时状态 | `useSessionStatus` + `bookActivity`（进行中/待处理/未读），支持减少动画 |
| 模式切换 | `sidebar.workspaces` 注册与释放、`ModeButton`、宿主本地存储记住选择 |
| 安装清单 | [package.json](../package.json) 声明 `dsh.bundle.patch` 与 `dsh.client`，预构建客户端纳入源码 |

## 验证记录与边界

实测平台为 **Windows / DSH 0.3.0-rc.2（隔离 Web Host）+ Edge（Playwright core）+ 虚构项目库**。macOS 和 Linux 未单独实机验证。

| 范围 | 结果 |
| --- | --- |
| 逻辑测试 | `npm test`：17 项通过（书目投影与计数、封面文案、活动/未读、相对时间、归档过滤、置顶、当前会话归属、项目菜单、目录选择回退） |
| 构建 | `npm run build` 成功；`client.js` 只要求宿主提供的 `react`、`react/jsx-runtime`、`react-dom`，不引用宿主 UI 基础组件包 |
| 隔离 UI 端到端 | 16 段流程全部通过、运行时零插件错误：详见 [README](../README.md#开发与验证) 的列表；覆盖书架、切换、折叠、搜索、封面墙、菜单、重命名、设置保存、移除确认与单一取消、归档自动视图与恢复、创建项目、移除保留数据、模式往返 |
| 文件夹浏览器 | 宿主解析为 browse 能力时，目录列表、路径浏览、选用文件夹、创建并命名项目通过 |
| 移除保留数据 | 删除工作区后项目文件夹仍存在；该项目的会话日志文件哈希不变；移除确认前取消不会改登记 |
| 外部边界 | 未测试宿主目录选择器的真实系统对话框（测试中以桌面桥 stub 提供路径）；未测试远程浏览器登录与真实市场审核；`/` 在输入框和编辑区中按设计不触发 |

## 隐私、权限与安装行为

- 发行包 13 个文件，没有个人项目、会话数据库、配置凭据或演示种子。
- 不新增 HTTP 服务端接口或安装期执行脚本；服务端入口为空 `apply()`。
- 重命名、移除、文件夹动作按宿主权限与能力显示，请求仍由宿主验证。
- 封面属性与置顶只保存在浏览器本地存储；不向外部发送数据。
- [screenshots.json](../screenshots.json) 声明 5 张仓库内截图；全部来自虚构项目与隔离测试库。

## 2.0 界面

![常驻书架与章节目录](media/shelf.png)

![封面墙](media/cover-wall.png)

![对话内容搜索](media/palette.png)

[更新记录](../CHANGELOG.md) · [操作说明](../README.md)
