import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const PLACEHOLDER_PATTERN = /(?:<[^>]+>|replace[-_ ]?me|changeme|example)/iu;
const ENVIRONMENT_SPECIFIC_VARS = new Set([
  "ADMIN_USER_IDS",
  "ALLOWED_ORIGINS",
  "APP_BASE_URL",
  "BETTER_AUTH_URL",
  "EMAIL_SENDER_ADDRESS",
  "PAYMENT_AUTOMATION_USER_ID",
  "STRIPE_PRODUCT_ID",
  "STRIPE_PUBLISHABLE_KEY",
]);

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requireRecord(value, label) {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value;
}

function requireString(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} must be a non-empty string`);
  }
  const resolved = value.trim();
  if (PLACEHOLDER_PATTERN.test(resolved)) {
    throw new Error(`${label} still contains a placeholder`);
  }
  return resolved;
}

function requireTarget(value, label, productionValues) {
  const target = requireString(value, label);
  if (productionValues.has(target)) {
    throw new Error(`${label} must not reuse a production value`);
  }
  return target;
}

function addString(values, value) {
  if (typeof value === "string" && value.trim()) {
    values.add(value.trim());
  }
}

export function collectProductionValues(configs) {
  const values = new Set();
  for (const config of configs) {
    addString(values, config.name);
    for (const database of config.d1_databases ?? []) {
      addString(values, database.database_name);
      addString(values, database.database_id);
      addString(values, database.preview_database_id);
    }
    for (const namespace of config.kv_namespaces ?? []) {
      addString(values, namespace.id);
      addString(values, namespace.preview_id);
    }
    for (const bucket of config.r2_buckets ?? []) {
      addString(values, bucket.bucket_name);
      addString(values, bucket.preview_bucket_name);
    }
    for (const dataset of config.analytics_engine_datasets ?? []) {
      addString(values, dataset.dataset);
    }
    for (const queue of config.queues?.producers ?? []) {
      addString(values, queue.queue);
    }
    for (const queue of config.queues?.consumers ?? []) {
      addString(values, queue.queue);
      addString(values, queue.dead_letter_queue);
    }
    for (const service of config.services ?? []) {
      addString(values, service.service);
    }
    for (const binding of config.send_email ?? []) {
      for (const address of binding.allowed_sender_addresses ?? []) {
        addString(values, address);
      }
    }
    for (const key of ENVIRONMENT_SPECIFIC_VARS) {
      addString(values, config.vars?.[key]);
    }
  }
  return values;
}

function resolveBindingResource(resources, group, binding, label) {
  const groupRecord = requireRecord(resources[group], `resources.${group}`);
  return requireRecord(groupRecord[binding], `${label} (${binding})`);
}

function remapD1(databases, resources, productionValues) {
  if (!Array.isArray(databases)) return undefined;
  return databases.map((database) => {
    const target = resolveBindingResource(
      resources,
      "d1Databases",
      database.binding,
      "D1 resource",
    );
    return {
      ...database,
      database_name: requireTarget(
        target.database_name,
        `D1 ${database.binding}.database_name`,
        productionValues,
      ),
      database_id: requireTarget(
        target.database_id,
        `D1 ${database.binding}.database_id`,
        productionValues,
      ),
      ...(database.preview_database_id
        ? {
            preview_database_id: requireTarget(
              target.preview_database_id,
              `D1 ${database.binding}.preview_database_id`,
              productionValues,
            ),
          }
        : {}),
    };
  });
}

function remapKv(namespaces, resources, productionValues) {
  if (!Array.isArray(namespaces)) return undefined;
  return namespaces.map((namespace) => {
    const target = resolveBindingResource(
      resources,
      "kvNamespaces",
      namespace.binding,
      "KV resource",
    );
    return {
      ...namespace,
      id: requireTarget(
        target.id,
        `KV ${namespace.binding}.id`,
        productionValues,
      ),
      ...(namespace.preview_id
        ? {
            preview_id: requireTarget(
              target.preview_id,
              `KV ${namespace.binding}.preview_id`,
              productionValues,
            ),
          }
        : {}),
    };
  });
}

function remapR2(buckets, resources, productionValues) {
  if (!Array.isArray(buckets)) return undefined;
  return buckets.map((bucket) => {
    const target = resolveBindingResource(
      resources,
      "r2Buckets",
      bucket.binding,
      "R2 resource",
    );
    return {
      ...bucket,
      bucket_name: requireTarget(
        target.bucket_name,
        `R2 ${bucket.binding}.bucket_name`,
        productionValues,
      ),
      ...(bucket.preview_bucket_name
        ? {
            preview_bucket_name: requireTarget(
              target.preview_bucket_name,
              `R2 ${bucket.binding}.preview_bucket_name`,
              productionValues,
            ),
          }
        : {}),
    };
  });
}

function remapAnalytics(datasets, resources, productionValues) {
  if (!Array.isArray(datasets)) return undefined;
  return datasets.map((dataset) => {
    const target = resolveBindingResource(
      resources,
      "analyticsEngineDatasets",
      dataset.binding,
      "Analytics Engine resource",
    );
    return {
      ...dataset,
      dataset: requireTarget(
        target.dataset,
        `Analytics Engine ${dataset.binding}.dataset`,
        productionValues,
      ),
    };
  });
}

function remapQueueList(queues, resources, label, productionValues) {
  if (!Array.isArray(queues)) return undefined;
  const queueTargets = requireRecord(resources.queues, "resources.queues");
  return queues.map((queue) => {
    const remapped = {
      ...queue,
      queue: requireTarget(
        queueTargets[queue.queue],
        `${label} ${queue.queue}`,
        productionValues,
      ),
    };
    if (queue.dead_letter_queue) {
      remapped.dead_letter_queue = requireTarget(
        queueTargets[queue.dead_letter_queue],
        `${label} dead-letter queue ${queue.dead_letter_queue}`,
        productionValues,
      );
    }
    return remapped;
  });
}

function remapQueues(queues, resources, productionValues) {
  if (!isRecord(queues)) return undefined;
  return {
    ...queues,
    ...(queues.producers
      ? {
          producers: remapQueueList(
            queues.producers,
            resources,
            "queue producer",
            productionValues,
          ),
        }
      : {}),
    ...(queues.consumers
      ? {
          consumers: remapQueueList(
            queues.consumers,
            resources,
            "queue consumer",
            productionValues,
          ),
        }
      : {}),
  };
}

function remapServices(services, resources, productionValues) {
  if (!Array.isArray(services)) return undefined;
  const serviceTargets = requireRecord(
    resources.services,
    "resources.services",
  );
  return services.map((service) => ({
    ...service,
    service: requireTarget(
      serviceTargets[service.binding],
      `service ${service.binding}`,
      productionValues,
    ),
  }));
}

function remapSendEmail(bindings, resources, productionValues) {
  if (!Array.isArray(bindings)) return undefined;
  const senderTargets = requireRecord(
    resources.emailSenders,
    "resources.emailSenders",
  );
  return bindings.map((binding) => {
    const target = requireRecord(
      senderTargets[binding.name],
      `email sender ${binding.name}`,
    );
    if (
      !Array.isArray(target.allowed_sender_addresses) ||
      target.allowed_sender_addresses.length === 0
    ) {
      throw new Error(
        `email sender ${binding.name}.allowed_sender_addresses must be a non-empty array`,
      );
    }
    return {
      ...binding,
      allowed_sender_addresses: target.allowed_sender_addresses.map(
        (address, index) =>
          requireTarget(
            address,
            `email sender ${binding.name}.allowed_sender_addresses[${index}]`,
            productionValues,
          ),
      ),
    };
  });
}

function resolveVars(baseConfig, environmentConfig, manifest, configPath) {
  const baseVars = isRecord(baseConfig.vars) ? baseConfig.vars : {};
  const environmentVars = isRecord(environmentConfig.vars)
    ? environmentConfig.vars
    : {};
  const globalVars = isRecord(manifest.vars) ? manifest.vars : {};
  const configVarsRoot = isRecord(manifest.configVars)
    ? manifest.configVars
    : {};
  const configVars = isRecord(configVarsRoot[configPath])
    ? configVarsRoot[configPath]
    : {};
  const applicableGlobalVars = Object.fromEntries(
    Object.entries(globalVars).filter(
      ([key]) => key in baseVars || key in environmentVars,
    ),
  );
  return {
    ...baseVars,
    ...environmentVars,
    ...applicableGlobalVars,
    ...configVars,
    ENVIRONMENT: manifest.environment,
  };
}

function validateEnvironmentSpecificVars(
  baseConfig,
  resolvedConfig,
  manifest,
  configPath,
  productionValues,
) {
  const baseVars = isRecord(baseConfig.vars) ? baseConfig.vars : {};
  const resolvedVars = isRecord(resolvedConfig.vars) ? resolvedConfig.vars : {};
  const globalVars = isRecord(manifest.vars) ? manifest.vars : {};
  const configVarsRoot = isRecord(manifest.configVars)
    ? manifest.configVars
    : {};
  const configVars = isRecord(configVarsRoot[configPath])
    ? configVarsRoot[configPath]
    : {};

  for (const key of ENVIRONMENT_SPECIFIC_VARS) {
    if (!(key in baseVars)) continue;
    const explicitValue = configVars[key] ?? globalVars[key];
    requireTarget(
      explicitValue,
      `${configPath} variable ${key}`,
      productionValues,
    );
    requireTarget(
      resolvedVars[key],
      `${configPath} resolved variable ${key}`,
      productionValues,
    );
    if (
      manifest.environment !== "production" &&
      key === "STRIPE_PUBLISHABLE_KEY" &&
      /^pk_live_/u.test(String(resolvedVars[key]))
    ) {
      throw new Error(
        `${configPath} variable STRIPE_PUBLISHABLE_KEY must use a test key outside production`,
      );
    }
  }
}

function validateUniqueTargets(mapping, label, issues) {
  if (!isRecord(mapping)) return;
  const owners = new Map();
  for (const [source, targetValue] of Object.entries(mapping)) {
    if (typeof targetValue !== "string" || !targetValue.trim()) continue;
    const target = targetValue.trim();
    const existing = owners.get(target);
    if (existing && existing !== source) {
      issues.push(
        `${label} mappings ${existing} and ${source} must not share target ${target}`,
      );
    } else {
      owners.set(target, source);
    }
  }
}

export function buildEnvironmentConfig(
  baseConfig,
  manifestEnvironment,
  configPath,
  environmentName,
  productionValues = collectProductionValues([baseConfig]),
) {
  const manifest = requireRecord(
    manifestEnvironment,
    `environments.${environmentName}`,
  );
  if (manifest.environment !== environmentName) {
    throw new Error(
      `environments.${environmentName}.environment must equal "${environmentName}"`,
    );
  }
  const resources = requireRecord(manifest.resources, "resources");
  const environmentConfig = isRecord(baseConfig.env?.[environmentName])
    ? baseConfig.env[environmentName]
    : {};
  const baseName = requireString(baseConfig.name, `${configPath} name`);
  const resolvedName = environmentConfig.name
    ? requireTarget(
        environmentConfig.name,
        `${configPath} environment name`,
        productionValues,
      )
    : requireTarget(
        `${baseName}-${environmentName}`,
        `${configPath} generated environment name`,
        productionValues,
      );

  const sourceD1 =
    environmentConfig.d1_databases ?? baseConfig.d1_databases;
  const sourceKv =
    environmentConfig.kv_namespaces ?? baseConfig.kv_namespaces;
  const sourceR2 =
    environmentConfig.r2_buckets ?? baseConfig.r2_buckets;
  const sourceAnalytics =
    environmentConfig.analytics_engine_datasets ??
    baseConfig.analytics_engine_datasets;
  const sourceQueues = environmentConfig.queues ?? baseConfig.queues;
  const sourceServices = environmentConfig.services ?? baseConfig.services;
  const sourceEmail = environmentConfig.send_email ?? baseConfig.send_email;

  const resolved = {
    ...baseConfig,
    ...environmentConfig,
    name: resolvedName,
    vars: resolveVars(baseConfig, environmentConfig, manifest, configPath),
    ...(sourceD1
      ? { d1_databases: remapD1(sourceD1, resources, productionValues) }
      : {}),
    ...(sourceKv
      ? { kv_namespaces: remapKv(sourceKv, resources, productionValues) }
      : {}),
    ...(sourceR2
      ? { r2_buckets: remapR2(sourceR2, resources, productionValues) }
      : {}),
    ...(sourceAnalytics
      ? {
          analytics_engine_datasets: remapAnalytics(
            sourceAnalytics,
            resources,
            productionValues,
          ),
        }
      : {}),
    ...(sourceQueues
      ? { queues: remapQueues(sourceQueues, resources, productionValues) }
      : {}),
    ...(sourceServices
      ? {
          services: remapServices(
            sourceServices,
            resources,
            productionValues,
          ),
        }
      : {}),
    ...(sourceEmail
      ? {
          send_email: remapSendEmail(
            sourceEmail,
            resources,
            productionValues,
          ),
        }
      : {}),
  };
  delete resolved.env;

  validateEnvironmentSpecificVars(
    baseConfig,
    resolved,
    manifest,
    configPath,
    productionValues,
  );
  return resolved;
}

export function loadDeploymentManifest(manifestPath, environmentName) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Unable to read deployment manifest ${manifestPath}: ${message}`,
    );
  }
  if (parsed.schemaVersion !== 1) {
    throw new Error("Deployment manifest schemaVersion must be 1");
  }
  const environments = requireRecord(
    parsed.environments,
    "deployment manifest environments",
  );
  return requireRecord(
    environments[environmentName],
    `deployment manifest environments.${environmentName}`,
  );
}

export function validateEnvironmentConfigs(options) {
  const issues = [];
  const resources = isRecord(options.manifestEnvironment?.resources)
    ? options.manifestEnvironment.resources
    : {};
  validateUniqueTargets(resources.queues, "queue", issues);
  validateUniqueTargets(resources.services, "service", issues);

  const productionValues = collectProductionValues(
    options.configs.map(({ config }) => config),
  );
  const resolvedConfigs = [];
  for (const { config, configPath } of options.configs) {
    try {
      resolvedConfigs.push(
        buildEnvironmentConfig(
          config,
          options.manifestEnvironment,
          configPath,
          options.environmentName,
          productionValues,
        ),
      );
    } catch (error) {
      issues.push(
        error instanceof Error
          ? error.message
          : `${configPath}: ${String(error)}`,
      );
    }
  }

  const workerNames = new Set(resolvedConfigs.map((config) => config.name));
  for (const config of resolvedConfigs) {
    for (const service of config.services ?? []) {
      if (!workerNames.has(service.service)) {
        issues.push(
          `${config.name} service ${service.binding} targets ${service.service}, which is not a generated worker name`,
        );
      }
    }
  }
  return issues;
}

export function generatedConfigPath(configPath, environmentName) {
  const fileName = basename(configPath).replace(/\.jsonc?$/u, "");
  return join(
    dirname(configPath),
    `.${fileName}.generated-${environmentName}.json`,
  );
}

export function writeEnvironmentConfig(options) {
  const outputPath = generatedConfigPath(
    options.sourcePath,
    options.environmentName,
  );
  const config = buildEnvironmentConfig(
    options.config,
    options.manifestEnvironment,
    options.configKey,
    options.environmentName,
    options.productionValues,
  );
  writeFileSync(outputPath, `${JSON.stringify(config, null, 2)}\n`, {
    mode: 0o600,
  });
  return outputPath;
}
