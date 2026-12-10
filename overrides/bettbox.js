const main = (config) => {
  const oldGroups = new Set((config["proxy-groups"] || []).map((group) => group.name));
  const nodeNames = new Set((config.proxies || []).map((proxy) => proxy.name));
  const proxyPolicy = "节点选择";
  // 代理组名和节点名共用命名空间。
  let selectorName = proxyPolicy;
  for (let suffix = 2; nodeNames.has(selectorName); suffix++) {
    selectorName = `${proxyPolicy} ${suffix}`;
  }
  config["proxy-groups"] = [{ name: selectorName, type: "select", "include-all": true }];

  // DNS、嗅探和 TUN 可能引用订阅自带的规则集。
  const dependencies = new Set([
    ...(config.tun?.["route-address-set"] || []),
    ...(config.tun?.["route-exclude-address-set"] || []),
  ]);
  const collectDependencies = (value) => {
    if (typeof value === "string") {
      const colonReference = /^\s*rule-set:\s*(.+)$/i.exec(value);
      const filterRule = /^\s*RULE-SET\s*,\s*([^,]+)/i.exec(value);
      for (const name of colonReference?.[1].split(",") || []) dependencies.add(name.trim());
      if (filterRule) dependencies.add(filterRule[1].trim());
    } else if (value && typeof value === "object") {
      for (const [key, entry] of Object.entries(value)) {
        collectDependencies(key);
        collectDependencies(entry);
      }
    }
  };
  collectDependencies(config.dns);
  collectDependencies(config.sniffer);

  const providers = Object.fromEntries(Object.entries(config["rule-providers"] || {})
    .filter(([name]) => dependencies.has(name))
    .map(([name, provider]) => [name, oldGroups.has(provider.proxy)
      ? { ...provider, proxy: selectorName }
      : provider]));
  providers["nfgood-direct"] = {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://raw.githubusercontent.com/qianye9998/clash-rules-simple/refs/heads/main/rules/direct.yaml",
    path: "./ruleset/nfgood/direct.yaml",
    interval: 86400,
  };
  config["rule-providers"] = providers;
  delete config["sub-rules"];
  config.rules = [
    "RULE-SET,nfgood-direct,DIRECT",
    `MATCH,${selectorName}`,
  ];
  return config;
};
