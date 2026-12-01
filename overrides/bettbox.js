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

  const targetAtEnd = new Set([
    "NOT", "OR", "AND", "DOMAIN-REGEX", "PROCESS-NAME-REGEX", "PROCESS-PATH-REGEX",
  ]);
  const updateRule = (rule) => {
    const fields = rule.split(",");
    const type = fields[0].trim().toUpperCase();
    // SUB-RULE 的目标是子规则集名称。
    if (type === "SUB-RULE") return rule;
    const targetIndex = type === "MATCH" ? 1 : targetAtEnd.has(type) ? fields.length - 1 : 2;
    if (targetIndex >= fields.length || !oldGroups.has(fields[targetIndex].trim())) return rule;
    fields[targetIndex] = selectorName;
    return fields.join(",");
  };
  const existingRules = Array.isArray(config.rules) ? config.rules : [];
  const fallbackIndex = existingRules.findIndex((rule) => /^\s*MATCH\s*,/i.test(rule));
  for (const [name, rules] of Object.entries(config["sub-rules"] || {})) {
    config["sub-rules"][name] = rules.map(updateRule);
  }

  const providers = { ...config["rule-providers"] };
  for (const [name, provider] of Object.entries(providers)) {
    if (oldGroups.has(provider.proxy)) {
      providers[name] = { ...provider, proxy: selectorName };
    }
  }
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
    `RULE-SET,nfgood-proxy,${selectorName}`,
    "RULE-SET,nfgood-direct,DIRECT",
  ];
  const inheritedRules = (fallbackIndex < 0 ? existingRules : existingRules.slice(0, fallbackIndex))
    .filter((rule) => !/^\s*RULE-SET\s*,\s*nfgood-(?:reject|proxy|direct)\s*,/i.test(rule))
    .map(updateRule);
  config.rules = [...new Set([...priorityRules, ...inheritedRules]), `MATCH,${selectorName}`];
  return config;
};
