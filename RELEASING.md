# 发布新版本

发布由 [release-please](https://github.com/googleapis/release-please) 准备版本号与 CHANGELOG，[release.yml](.github/workflows/release.yml) 负责打 tag、创建 GitHub Release，并通过 **npm Trusted Publishing（GitHub OIDC）** 发布到 npm。

## 发布步骤

1. 以 [Conventional Commits](https://www.conventionalcommits.org/) 提交到 `main`（`feat:` / `fix:` / `perf:` / `refactor:` 等）。push 后 `release.yml` 的 release-please job 会自动创建或更新 **Release PR**：
   - 按提交计算下一个 SemVer 版本并更新 `package.json`；
   - 把本版本条目写进 `CHANGELOG.md`（`feat` → 新增，`fix` → 修复，`perf` / `refactor` → 改进；`docs` / `test` / `chore` / `ci` 不列出）；
   - 0.x 阶段 `feat` 与破坏性变更都只升次版本号（`bump-minor-pre-major: true`）。
2. **审核 Release PR（发布审批点）**：核对版本号，并把 `CHANGELOG.md` 本版本一节润色成面向用户的更新日志（新增、改进、修复三类，没有就写“无”，用简体中文，不照搬 commit 信息）。直接编辑 PR 分支上的 `CHANGELOG.md` 并推送。
3. **合并 Release PR 即批准发布**。同一次 workflow 运行中 release-please 会打 `vX.Y.Z` 标签并创建 GitHub Release（正文为 release-please 按 commit 自动生成的条目——PR 分支上对 `CHANGELOG.md` 的手工润色只保证仓库内 CHANGELOG 正确，不会进入 Release 正文）；随后 `publish` job 会：
   - 检出该标签并校验与 `package.json.version` 一致；
   - 安装测试依赖（`npm install --no-audit --no-fund --no-package-lock`），运行 `npm run check` 与 `npm test`；
   - 若 npm 已有同版本则跳过上传；否则 `npm publish --access public --tag latest|next`（Trusted Publishing 自动附带 provenance）；
   - 轮询确认版本可从 npm 官方源读取。
   - 正式版发到 `latest`，预发布版（`vX.Y.Z-beta.1`）发到 `next`。
4. **合并后用润色稿覆盖 Release 正文**：把审核过的更新日志存为外层 `release-notes-X.Y.Z.md`，执行 `gh release edit vX.Y.Z --notes-file release-notes-X.Y.Z.md`，并回读正文确认；否则 Release 页面展示的就是未经润色的自动生成内容。
5. 备选路径：
   - 手动 `gh release create vX.Y.Z --target main --title "vX.Y.Z" --notes-file release-notes.md`：`release` 事件会触发 `publish` job。
   - 在 Actions 页面手动运行 **Release and publish to npm** 并输入已有标签（如 `v0.3.1`）补发；npm 已有同版本则安全跳过。

## 一次性配置：npm Trusted Publishing

0. **先给 npm 账号开启 2FA（`auth-and-writes`）**：未开启时 `npm trust` 与网页配置都会被 registry 拒绝，返回 `403 {"message":"Please enable 2fa for your account"}`（2026-12-24 对账号 `dingniuniu` 实测 `tfa: false`）。在 npmjs.com → Account → Two-Factor Authentication 用验证器 App 或安全密钥开启，级别选 `auth-and-writes`；也可在交互终端运行 `npm profile enable-2fa auth-and-writes --registry https://registry.npmjs.org`。开启后 `npm trust` 会要求 OTP 或浏览器确认，必须在真实交互终端运行（无 TTY 的脚本里 `otplease` 无法弹提示，只会报 403）。

1. 在 npmjs.com → 包 `dsh-t3-model-picker-enhanced` → Settings → **Trusted Publisher** → GitHub Actions：
   - Organization or user：`DingLiPlus`
   - Repository：`dsh-t3-model-picker-enhanced`
   - Workflow filename：`release.yml`
   - Environment name：留空
   - Allowed actions：勾选允许直接 **`npm publish`**（2026-09-03 后新建的连接默认只有 `npm stage publish`）。

   也可在已登录 npm 的终端运行：

   ```sh
   npm trust github dsh-t3-model-picker-enhanced --repo DingLiPlus/dsh-t3-model-picker-enhanced --file release.yml --allow-publish --registry https://registry.npmjs.org
   ```

2. 需要 npm CLI ≥ 11.5.1、Node ≥ 22.14.0；workflow 会检查 npm 版本，过低时自动升级。
3. 仓库 Settings → Actions → General → Workflow permissions 需允许 GitHub Actions 创建 Pull Request（`can_approve_pull_request_reviews=true`）。
4. OIDC 发布验证成功后，不需要也不应再配置 `NPM_TOKEN`；若之前手动发布用过令牌，可作废。

## 注意

- `.release-please-manifest.json` 记录当前已发布版本（`0.3.1`），由 release-please 自动维护；不要手工改 `package.json` 版本绕过 Release PR。
- 旧的 `CHANGELOG.md` 条目为手工英文格式，新条目会由 release-please 以中文小节生成并追加在上方；以 Release PR 中的内容为准。
- 发布日志要求与 dsh-desktop-ball 相同：未经润色的自动生成内容不能直接当作发布日志。
