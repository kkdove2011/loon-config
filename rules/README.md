# 分流规则

## AI 分流

`AI.lsr` 收录墨鱼（ddgksf2013）的 101 条 AI 分流规则，保留上游域名匹配方式和顺序。[上游规则](https://ddgksf2013.top/filter/Ai.yaml)

在 Loon 的远程规则中添加订阅地址，并选择你的 AI 代理策略组。也可以在配置的 `[Remote Rule]` 中添加下面这行，把 `PROXY` 换成实际的策略组名。

```ini
https://raw.githubusercontent.com/kkdove2011/loon-config/main/rules/AI.lsr,PROXY
```
