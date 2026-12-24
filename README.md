# dsh-codex-model-picker

![CI](https://github.com/Trajan-by/dsh-codex-model-picker/actions/workflows/ci.yml/badge.svg)
![Release](https://img.shields.io/github/v/release/Trajan-by/dsh-codex-model-picker?sort=semver)
![License](https://img.shields.io/github/license/Trajan-by/dsh-codex-model-picker)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white)

Codex 风格的 DSH 底部模型选择栏：搜索并勾选模型，用彩虹点阵滑轨滑动选择思考强度。

A Codex-style model picker for the DeepSeek Harness (DSH) composer: search and
check a model, then slide a rainbow-dot slider to pick the reasoning effort.

![预览](docs/preview.svg)

## 功能 / Features

- 触发按钮显示当前模型名与思考强度徽标
- 弹层内搜索模型（名称 / 供应商 / id 均可匹配）
- 模型按供应商分组，组可折叠，当前模型带 ✓ 勾选
- 底部「思考强度」滑轨：彩虹点阵轨道 + 吸附档位 + 实时档位徽标
- 拖动滑轨松手提交；方向键 / Home / End 逐档，Enter / Space 立即提交
- 有 `auto` 档位的模型提供独立「自动」按钮；单档位显示静态按钮，无档位不显示滑轨
- 选择中的等待动画、失败提示与重试
- 中文 / English 双语界面文案
- 按会话隔离：每个会话独立保存当前模型与思考强度

## 安装 / Install

把插件目录 link 进 DSH profile，并把插件名加入 `dsh.profile.bundles`：

```console
cd "C:\Users\<you>\.dsh\profiles\desktop"
npm install "link:D:/path/to/dsh-codex-model-picker"
```

然后编辑 profile 的 `package.json`：

```json
{
  "dependencies": {
    "dsh-codex-model-picker": "link:D:/path/to/dsh-codex-model-picker"
  },
  "dsh": {
    "profile": {
      "bundles": ["dsh-codex-model-picker"]
    }
  }
}
```

修改客户端代码后，点 DSH 窗口右上角的刷新按钮即可热更新，无需重启。

## 更新 / Update

替换插件目录内容（或重新 `npm install`），再按一次刷新按钮。版本变更见
[CHANGELOG](CHANGELOG.md)。

## 卸载 / Uninstall

从 `dsh.profile.bundles` 移除 `"dsh-codex-model-picker"`，并在 profile 目录执行
`npm uninstall dsh-codex-model-picker`，刷新页面即可恢复默认模型选择器。

## 兼容性 / Compatibility

- 宿主：DeepSeek Harness（含 `@deepseek-ai/dsh-client-ui-slots`、
  `@deepseek-ai/dsh-client-ui-model-selection`、`@deepseek-ai/dsh-client-locale` 的客户端模块图）
- 推理档位由模型目录动态提供（如 off / low / high / max），插件不写死档位表
- Node.js ≥ 20 仅用于开发测试；插件本体在浏览器运行

## 开发与测试 / Development

零依赖，测试使用 Node 内置测试运行器：

```console
npm run check   # 语法检查（index.js / client.js）
npm test        # node --test：逻辑白盒测试 + 插件接线 + 包元数据
```

测试通过一个 Node vm 环境加载 `client.js`（`__DSH_CODEX_TEST__` 导出纯函数），
不依赖浏览器。

## 参与贡献 / Contributing

欢迎提交 issue 与 PR，详见 [CONTRIBUTING.md](CONTRIBUTING.md)；
社区行为规范见 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## License

[MIT](LICENSE)

---

### English summary

`dsh-codex-model-picker` replaces the DSH composer model selector with a
Codex-like popup: a searchable, provider-grouped model list with check marks,
plus a rainbow-dot reasoning-effort slider with detent snapping, keyboard
support and per-session isolation. It is a zero-dependency browser plugin for
DeepSeek Harness; tests run with Node's built-in runner (`npm test`).
Licensed under MIT.
