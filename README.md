# mcp-config-wizard

WorkBuddy 技能（skill）：把第三方 MCP 服务一键配置进 `~/.workbuddy/mcp.json`，覆盖
stdio / streamableHttp / SSE 三种传输，含编译、握手自检与跨平台加固。

## 安装到 WorkBuddy

将本仓库内容放入 `~/.workbuddy/skills/mcp-config-wizard/` 即可，WorkBuddy 启动时会自动加载。

```bash
git clone <this-repo> ~/.workbuddy/skills/mcp-config-wizard
```

## 功能

- 从**本地 zip / npm 包 / 远端 git URL** 生成 `mcp.json` 条目
- 自动 `npm install` + 编译（Node 包）；`uv` 处理（Python/FastMCP 包）
- **两端都有协议级实测**：
  - stdio → `verify_mcp.js`（handshake / `capabilities.experimental` 检测与自愈 / 强制 GBK 编码探测）
  - streamableHttp → `probe_mcp_http.js`（鉴权形态识别 → 真对照 → session → `tools/list` → 真实调用）
- 远端**四种鉴权形态**自动识别：URL 参数 / Bearer 头 / 自定义头 / env 转发头
- **跨平台可移植**：默认裸 `node`（PATH 解析），可选绝对路径单机加固
- curated 补丁注册表（如 openpharma fda-mcp-server 的 experimental 广播修复）

## 目录

- `SKILL.md` —— 完整使用说明与排错表（权威文档）
- `scripts/` —— `scaffold_mcp.js`（生成/编译/自检）、`verify_mcp.js`（stdio 验证）、`probe_mcp_http.js`（远端深验）、`lib.js` / `lang.js`（共享工具）
- `templates/` —— 生成用模板
- `known_patches.json` —— 已知包的预置补丁

详见 [SKILL.md](SKILL.md)。

## 发布渠道与版本管理（WorkBuddy Open 平台为唯一运营渠道）

自 2026-11-26 起，**停止在 SkillHub（skillhub.cn）更新**；后续版本只在 **WorkBuddy 开放平台（open.workbuddy.cn）** 发布，并以**付费**形式提供。GitHub 仓库继续作为源码与 Apache-2.0 许可留档，不再承担分发职责。

- 版本号用 SemVer（`MAJOR.MINOR.PATCH`）。
- **GitHub tag（`vX.Y.Z`）仍是权威版本源**；仓库的 [CHANGELOG.md](CHANGELOG.md) 记录每次变更。
- 发版流程：① 在 `CHANGELOG.md` 加一条并改 `SKILL.md` / `skill.manifest.json` 的版本号 → ② `git tag vX.Y.Z` + `git push --tags` → ③ 按下方规则打包 → ④ 在 Open 平台后台上传新版本。
- Open 平台不会自动从 GitHub 拉取版本，需手动上传；同名版本如需替换，以平台是否允许覆盖为准。

### Open 平台打包要求（与 SkillHub 的关键差异）

1. `SKILL.md` frontmatter 必须同时具备两套管字段：SkillHub 兼容的 `displayName` / `description`，以及 Open 平台必需的 `display_name` / `display_name_en` / `description_zh` / `description_en`（并在 `metadata` 下写 `ai.workbuddy.*` 同名字段）。缺后者会报「缺少 Skill 中文展示名」等解析错误。
2. 包内不得包含 `.git/`、`.gitattributes`、`.gitignore`；`scripts/publish.js` / `release.sh` / `stress_test.sh` 按 `skill.manifest.json` 的 `exclude_paths` 不随包分发。
3. `LICENSE.txt` / `NOTICE.txt` 必须保留（Apache-2.0 归属声明要求）。

### 付费上架的硬约束（操作前先确认）

1. **付费方式（一次性买断 / 按月订阅）在上架后不可更改**；免费资产不能直接转付费，必须在发布时就选好模式。若 Open 平台已有免费版本，需新建付费版本而非修改旧版。
2. 开通收款账户的前置条件：完成开发者实名认证、账号无违规记录、至少有一个已审核通过的技能/专家；之后需完成微信签约。
3. 定价范围 1–9999 元；内测期平台服务费 1%。
4. 个人开发者首个付费产品审核通过后，才能继续提交后续付费产品。
5. 付费资产在云端加密运行，购买者无法下载底层提示词或反向蒸馏。

## 许可与署名

本项目以 **Apache License 2.0** 授权，著作权人 hupan。

- 原仓库：<https://github.com/Philip0910732123/mcp-config-wizard>
- 许可全文：[LICENSE.txt](LICENSE.txt)
- 归属声明要求：[NOTICE.txt](NOTICE.txt)
- 文件指纹：`MCPWIZ-FP-2026-HUPAN-7C41`

可以自由使用、修改、再分发（含商业用途）。**再分发时须保留 LICENSE.txt 与 NOTICE.txt 中的归属声明；修改过的文件须显著标注"已被修改"。**

更名后再发布是允许的，但更名属于修改，因此更名版本必须同时标明它基于 `mcp-config-wizard` 修改，并保留原作者署名与原仓库地址。**只改名、抹掉署名**，同时违反 Apache-2.0 第 4(b)、4(d) 条，可依许可主张违约并向发布平台投诉。

