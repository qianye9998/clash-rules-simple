# Clash Rules Simple

将上游规则和自定义直连条目合并为一份 Mihomo / Clash Meta 直连规则集。命中就直连，其余流量走代理。更新工作流每天北京时间 08:10 检查上游，有变更时更新 `main` 分支。[GitHub Actions](https://github.com/qianye9998/clash-rules-simple/actions/workflows/update-rules.yml)

## 拉取地址

`direct.yaml` 包含私有域名、Apple/iCloud、国内域名、局域网、国内 IP 和自定义直连。导入时选择 `behavior: classical` 和 `format: yaml`。[下载 direct.yaml](https://raw.githubusercontent.com/qianye9998/clash-rules-simple/refs/heads/main/rules/direct.yaml)

将示例里的 `rule-providers` 和 `rules` 合并到 Mihomo 配置，并把 `PROXY` 改成你的代理策略组名称。[clash-example.yaml](clash-example.yaml)

### Bettbox 覆写脚本

在 Bettbox 的脚本页面选择「从 URL 导入」或下载 `.js` 后选择「导入文件」，然后把脚本选为订阅的覆写脚本。[Bettbox 覆写脚本](https://raw.githubusercontent.com/qianye9998/clash-rules-simple/refs/heads/main/overrides/bettbox.js)

脚本生成一个手动的「节点选择」组。分流规则只有两条，命中 `direct.yaml` 就直连，其余交给「节点选择」。`direct.yaml` 已包含局域网和 `custom/direct.yaml` 里的自定义条目。

覆写会替换订阅原有的分流规则，包括广告拦截。订阅中被 DNS、嗅探或 TUN 引用的规则集仍用于对应功能。更新已导入的脚本后，重新应用覆写即可。

### 自定义直连

文件内有默认注释掉的精确域名、域名后缀、模糊匹配和 IP 网段示例。删掉示例行首的 `# `，再替换示例内容。每条规则占一行，策略由客户端的 `RULE-SET,direct,DIRECT` 指定。[在 GitHub 上编辑 `custom/direct.yaml`](https://github.com/qianye9998/clash-rules-simple/edit/main/custom/direct.yaml)

- `DOMAIN-KEYWORD,example-brand` 匹配域名中任意位置包含 `example-brand` 的网站。
- `DOMAIN-WILDCARD,api-*.example.net` 匹配 `api-east.example.net` 等域名。`*` 匹配零个或多个字符，`?` 匹配一个字符。

提交到 `main` 后，Actions 会自动合并并去重，发布到 `rules/direct.yaml`。自定义文件和生成结果都随公开仓库发布。

## 更新和验证

使用 Python 3.12。

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python scripts/update_rules.py
python scripts/update_rules.py --check
python scripts/verify_mihomo.py /path/to/mihomo
```

在 [`sources.yaml`](sources.yaml) 中增删或替换来源。域名的裸写法保留精确匹配，`+.example.com` 匹配根域和子域。当前启用的上游只有这两种写法。遇到 `*.example.com`、`.example.com` 或其他未支持模式时，脚本会报告来源与条目号，整次更新失败并保留上次输出。IP 规则区分 IPv4 和 IPv6，只有配置 `no-resolve: true` 的 IP 来源会添加该选项。`classical` 来源支持域名、IP 和进程名称或路径规则，默认未启用进程规则。

工作流在抓取失败或内核验证失败时停止提交。也可在 **Actions → Update Clash rules → Run workflow** 手动更新。北京时间 08:10 是计划触发时间，实际运行可能排队。公开仓库连续 60 天无活动时 GitHub 可能停用定时工作流，可在同一页面选择 **Enable workflow**。仓库的 Actions 策略需允许 `GITHUB_TOKEN` 写入。若默认分支要求通过 Pull Request 变更，则需相应调整发布方式。

## 来源和授权

本仓库把上游直连数据转换成 `classical` 格式，去重并排序。生成器及改编的规则集合保留 [GNU GPL v3 许可文本](LICENSE)。个别数据来源同时适用原许可。

| 项目 | 本项目用到的数据 | 上游许可 |
| --- | --- | --- |
| [Loyalsoldier/clash-rules](https://github.com/Loyalsoldier/clash-rules) | `release` 分支的直连规则 | [GPL-3.0](LICENSE) |
| [Loyalsoldier/v2ray-rules-dat](https://github.com/Loyalsoldier/v2ray-rules-dat) | 直连域名数据 | [GPL-3.0](https://github.com/Loyalsoldier/v2ray-rules-dat/blob/master/LICENSE) |
| [Loyalsoldier/domain-list-custom](https://github.com/Loyalsoldier/domain-list-custom) | Private、iCloud | [MIT](licenses/domain-list-custom-MIT.txt) |
| [felixonmars/dnsmasq-china-list](https://github.com/felixonmars/dnsmasq-china-list) | Apple | [WTFPL v2](licenses/dnsmasq-china-list.txt) |
| [Loyalsoldier/geoip](https://github.com/Loyalsoldier/geoip) | LAN、中国大陆网段 | [CC BY-SA 4.0](licenses/geoip-CC-BY-SA-4.0.txt) 与 [GPL-3.0](licenses/geoip-GPL-3.0.txt) |
