# dsh-codex-model-picker

![CI](https://github.com/Trajan-by/dsh-codex-model-picker/actions/workflows/ci.yml/badge.svg)
![Release](https://img.shields.io/github/v/release/Trajan-by/dsh-codex-model-picker?sort=semver)
![License](https://img.shields.io/github/license/Trajan-by/dsh-codex-model-picker)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white)

Codex 椋庢牸鐨?DSH 搴曢儴妯″瀷閫夋嫨鏍忥細鎼滅储骞跺嬀閫夋ā鍨嬶紝鐢ㄥ僵铏圭偣闃垫粦杞ㄦ粦鍔ㄩ€夋嫨鎬濊€冨己搴︺€?
A Codex-style model picker for the DeepSeek Harness (DSH) composer: search and
check a model, then slide a rainbow-dot slider to pick the reasoning effort.

![棰勮](docs/preview.svg)

## 鍔熻兘 / Features

- 瑙﹀彂鎸夐挳鏄剧ず褰撳墠妯″瀷鍚嶄笌鎬濊€冨己搴﹀窘鏍?- 寮瑰眰鍐呮悳绱㈡ā鍨嬶紙鍚嶇О / 渚涘簲鍟?/ id 鍧囧彲鍖归厤锛?- 妯″瀷鎸変緵搴斿晢鍒嗙粍锛岀粍鍙姌鍙狅紝褰撳墠妯″瀷甯?鉁?鍕鹃€?- 搴曢儴銆屾€濊€冨己搴︺€嶆粦杞細褰╄櫣鐐归樀杞ㄩ亾 + 鍚搁檮妗ｄ綅 + 瀹炴椂妗ｄ綅寰芥爣
- 鎷栧姩婊戣建鏉炬墜鎻愪氦锛涙柟鍚戦敭 / Home / End 閫愭。锛孍nter / Space 绔嬪嵆鎻愪氦
- 鏈?`auto` 妗ｄ綅鐨勬ā鍨嬫彁渚涚嫭绔嬨€岃嚜鍔ㄣ€嶆寜閽紱鍗曟。浣嶆樉绀洪潤鎬佹寜閽紝鏃犳。浣嶄笉鏄剧ず婊戣建
- 閫夋嫨涓殑绛夊緟鍔ㄧ敾銆佸け璐ユ彁绀轰笌閲嶈瘯
- 涓枃 / English 鍙岃鐣岄潰鏂囨
- 鎸変細璇濋殧绂伙細姣忎釜浼氳瘽鐙珛淇濆瓨褰撳墠妯″瀷涓庢€濊€冨己搴?
## 瀹夎 / Install

鎶婃彃浠剁洰褰?link 杩?DSH profile锛屽苟鎶婃彃浠跺悕鍔犲叆 `dsh.profile.bundles`锛?
```console
cd "C:\Users\<you>\.dsh\profiles\desktop"
npm install "link:D:/path/to/dsh-codex-model-picker"
```

鐒跺悗缂栬緫 profile 鐨?`package.json`锛?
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

淇敼瀹㈡埛绔唬鐮佸悗锛岀偣 DSH 绐楀彛鍙充笂瑙掔殑鍒锋柊鎸夐挳鍗冲彲鐑洿鏂帮紝鏃犻渶閲嶅惎銆?
## 鏇存柊 / Update

鏇挎崲鎻掍欢鐩綍鍐呭锛堟垨閲嶆柊 `npm install`锛夛紝鍐嶆寜涓€娆″埛鏂版寜閽€傜増鏈彉鏇磋
[CHANGELOG](CHANGELOG.md)銆?
## 鍗歌浇 / Uninstall

浠?`dsh.profile.bundles` 绉婚櫎 `"dsh-codex-model-picker"`锛屽苟鍦?profile 鐩綍鎵ц
`npm uninstall dsh-codex-model-picker`锛屽埛鏂伴〉闈㈠嵆鍙仮澶嶉粯璁ゆā鍨嬮€夋嫨鍣ㄣ€?
## 鍏煎鎬?/ Compatibility

- 瀹夸富锛欴eepSeek Harness锛堝惈 `@deepseek-ai/dsh-client-ui-slots`銆?  `@deepseek-ai/dsh-client-ui-model-selection`銆乣@deepseek-ai/dsh-client-locale` 鐨勫鎴风妯″潡鍥撅級
- 鎺ㄧ悊妗ｄ綅鐢辨ā鍨嬬洰褰曞姩鎬佹彁渚涳紙濡?off / low / high / max锛夛紝鎻掍欢涓嶅啓姝绘。浣嶈〃
- Node.js 鈮?20 浠呯敤浜庡紑鍙戞祴璇曪紱鎻掍欢鏈綋鍦ㄦ祻瑙堝櫒杩愯

## 寮€鍙戜笌娴嬭瘯 / Development

闆朵緷璧栵紝娴嬭瘯浣跨敤 Node 鍐呯疆娴嬭瘯杩愯鍣細

```console
npm run check   # 璇硶妫€鏌ワ紙index.js / client.js锛?npm test        # node --test锛氶€昏緫鐧界洅娴嬭瘯 + 鎻掍欢鎺ョ嚎 + 鍖呭厓鏁版嵁
```

娴嬭瘯閫氳繃涓€涓?Node vm 鐜鍔犺浇 `client.js`锛坄__DSH_CODEX_TEST__` 瀵煎嚭绾嚱鏁帮級锛?涓嶄緷璧栨祻瑙堝櫒銆?
## 鍙備笌璐＄尞 / Contributing

娆㈣繋鎻愪氦 issue 涓?PR锛岃瑙?[CONTRIBUTING.md](CONTRIBUTING.md)锛?绀惧尯琛屼负瑙勮寖瑙?[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)銆?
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
