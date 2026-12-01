const main = (config) => {
  // 留空时自动识别。也可以填入订阅中代理组的准确名称，例如「🚀 节点选择」。
  const preferredProxy = "";
  const existingRules = Array.isArray(config.rules) ? config.rules : [];
  const groups = (config["proxy-groups"] || []).map((group) => group.name);
  const nodes = (config.proxies || []).map((proxy) => proxy.name);
  const policies = new Set([...groups, ...nodes].filter((name) => typeof name === "string"));
  const fallbackIndex = existingRules.findIndex((rule) => /^\s*MATCH\s*,/i.test(rule));
  const originalFallback = fallbackIndex < 0 ? "" : existingRules[fallbackIndex].split(",")[1].trim();

  const proxyPolicy = preferredProxy || [
    originalFallback,
    "PROXY",
    ...groups.filter((name) => /节点选择|代理选择|默认代理|手动切换|^(Proxy|Select)$/i.test(name)),
    ...(groups.length === 1 ? groups : []),
    ...(nodes.length === 1 ? nodes : []),
  ].find((name) => policies.has(name));

  if (!policies.has(proxyPolicy)) {
    throw new Error("无法确定代理组。请编辑脚本顶部的 preferredProxy，填入订阅中代理组的准确名称。");
  }

  const providers = { ...config["rule-providers"] };
  const baseUrl = "https://raw.githubusercontent.com/qianye9998/clash-rules-simple/refs/heads/main/rules";
  for (const category of ["reject", "proxy", "direct"]) {
    providers[`nfgood-${category}`] = {
      type: "http",
      behavior: "classical",
      format: "yaml",
      url: `${baseUrl}/${category}.yaml`,
      path: `./ruleset/nfgood/${category}.yaml`,
      interval: 86400,
    };
  }
  config["rule-providers"] = providers;

  const priorityRules = [
    "DOMAIN,localhost,DIRECT",
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,lan,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,fe80::/10,DIRECT,no-resolve",
    "RULE-SET,nfgood-reject,REJECT",
    `RULE-SET,nfgood-proxy,${proxyPolicy}`,
    "RULE-SET,nfgood-direct,DIRECT",
  ];
  const inheritedRules = (fallbackIndex < 0 ? existingRules : existingRules.slice(0, fallbackIndex))
    .filter((rule) => !/^\s*RULE-SET\s*,\s*nfgood-(?:reject|proxy|direct)\s*,/i.test(rule));
  config.rules = [...new Set([...priorityRules, ...inheritedRules]), `MATCH,${proxyPolicy}`];
  return config;
};
