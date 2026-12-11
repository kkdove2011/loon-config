# macOS 办公网与 iPhone USB 分流

办公地址经 Wi-Fi，外网以 iPhone USB 为默认出口。Loon 对办公流量使用直连，原配置的外网代理策略继续生效。这台 Mac 上，办公 Wi-Fi 是 `en0`，已直连 `10.180.56.0/24`，网关是 `10.180.56.1`。iPhone USB 是 `en12`。换设备或 Wi-Fi 后先核实网关和接口名。

## 配置 macOS 路由

在「系统设置 → 网络 → 设定服务顺序」中，将 **iPhone USB** 排在 **Wi-Fi** 前面。两个网络都保持连接。办公网段内的设备使用 Wi-Fi 的直连路由，以下四个目标各自使用一条更具体的主机路由。

| 目标 | 用途 |
| --- | --- |
| `10.180.120.168` | 原配置已列出的内网主机 |
| `10.180.1.33` | ASM 客户端及 NAC 助手的服务端，TCP 80 |
| `10.180.120.12` | YUNO 服务端，TCP 443 |
| `10.180.248.251` | `luxshare-tech.com` 及其子域名使用的办公 DNS |

在 Mac「终端」运行缺少的命令。已添加的路由可直接进入验证步骤。临时路由在重启后需要重新添加。

```bash
sudo route -n add -host 10.180.120.168 10.180.56.1
sudo route -n add -host 10.180.1.33 10.180.56.1
sudo route -n add -host 10.180.120.12 10.180.56.1
sudo route -n add -host 10.180.248.251 10.180.56.1
```

## 配置 macOS 分域 DNS

下面两条命令让 `luxshare-tech.com` 和它的子域名使用办公 DNS `10.180.248.251`。这个 DNS 服务器通过上一步的主机路由走办公 Wi-Fi。

```bash
sudo mkdir -p /etc/resolver
printf 'nameserver 10.180.248.251\n' | sudo tee /etc/resolver/luxshare-tech.com
```

以后新增同后缀的网站会自动使用办公 DNS。若解析出的地址已被现有 Wi-Fi 路由覆盖，可以直接访问。若解析到其他办公地址，按实际 IP 或已确认的网段补 Wi-Fi 路由。新增其他域名后缀时，可以用同样的方法在 `/etc/resolver` 下添加以该后缀命名的文件。

## 导入 Loon 插件

[在 Loon 中一键安装办公分流插件](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fkkdove2011%2Floon-config%2Fmain%2Fplugins%2FMacOfficeSplit.plugin)

在装有 Loon 的 Mac 上打开链接，按 Loon 的提示导入并启用。如果浏览器没有唤起 Loon，可以复制 [插件原始地址](https://raw.githubusercontent.com/kkdove2011/loon-config/main/plugins/MacOfficeSplit.plugin) 到 Loon 的插件管理中手动添加。

主配置的 `interface-mode` 使用 `auto`，让 Loon 使用 macOS 的路由。插件对办公域名启用代理绕过和真实 IP，对已确认的目的地址使用直连，并将 `yunoint.luxshare-tech.com` 固定映射到 `10.180.120.12`。YUNO 迁移服务器后，需更新插件中的 `[Host]` 和对应的 macOS 路由。

插件的 `10.180.0.0/16` 用于绕过 Loon TUN，macOS 仍按各目的地址的路由选择网卡。启用插件前，移除主配置中旧的 YUNO `[Host]` 映射，以免与插件的固定 IP 定义冲突。

## 验证

先确认四个目标均显示 `gateway: 10.180.56.1` 和 `interface: en0`。再用 `scutil --dns` 检查 `luxshare-tech.com` 对应的 DNS 是否为 `10.180.248.251`，并用系统解析检查 YUNO 是否返回 `10.180.120.12`。

```bash
for ip in 10.180.120.168 10.180.1.33 10.180.120.12 10.180.248.251; do
  route -n get "$ip" | awk '/route to:|gateway:|interface:/'
done
scutil --dns | grep -A 4 'domain *: luxshare-tech.com'
dig +short @10.180.248.251 yunoint.luxshare-tech.com A
dscacheutil -q host -a name yunoint.luxshare-tech.com
```

`dig` 直接查询公司 DNS，`dscacheutil` 检查当前系统解析。如果 Chrome 仍缓存之前的 `NXDOMAIN`，用 `⌘Q` 完全退出 Chrome 后重试。[打开 YUNO](https://yunoint.luxshare-tech.com/YUNO/YUNOWeb/)

## 撤销

先停用 Loon 插件。若该分域 DNS 文件是按本文创建的，可以一并删除。按需撤销手动添加的路由，并将网络服务顺序调回。

```bash
sudo rm /etc/resolver/luxshare-tech.com
sudo route -n delete -host 10.180.120.168 10.180.56.1
sudo route -n delete -host 10.180.1.33 10.180.56.1
sudo route -n delete -host 10.180.120.12 10.180.56.1
sudo route -n delete -host 10.180.248.251 10.180.56.1
```

[Apple 网络服务顺序](https://support.apple.com/guide/mac-help/change-order-network-services-mac-mchlp2711/mac) · [Loon 插件语法](https://nsloon.app/docs/Plugin/) · [Loon DNS 映射](https://nsloon.app/docs/DNS/hostmap/)
