import { createRequire as __createRequire } from 'node:module'; var require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __knownSymbol = (name2, symbol) => (symbol = Symbol[name2]) ? symbol : Symbol.for("Symbol." + name2);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __using = (stack, value, async) => {
  if (value != null) {
    if (typeof value !== "object" && typeof value !== "function") __typeError("Object expected");
    var dispose, inner;
    if (async) dispose = value[__knownSymbol("asyncDispose")];
    if (dispose === void 0) {
      dispose = value[__knownSymbol("dispose")];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") __typeError("Object not disposable");
    if (inner) dispose = function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    };
    stack.push([async, dispose, value]);
  } else if (async) {
    stack.push([async]);
  }
  return value;
};
var __callDispose = (stack, error, hasError) => {
  var E = typeof SuppressedError === "function" ? SuppressedError : function(e, s, m, _) {
    return _ = Error(m), _.name = "SuppressedError", _.error = e, _.suppressed = s, _;
  };
  var fail = (e) => error = hasError ? new E(e, error, "An error was suppressed during disposal") : (hasError = true, e);
  var next = (it) => {
    while (it = stack.pop()) {
      try {
        var result = it[1] && it[1].call(it[2]);
        if (it[0]) return Promise.resolve(result).then(next, (e) => (fail(e), next()));
      } catch (e) {
        fail(e);
      }
    }
    if (hasError) throw error;
  };
  return next();
};

// node_modules/partial-json/dist/options.js
var require_options = __commonJS({
  "node_modules/partial-json/dist/options.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Allow = exports.ALL = exports.COLLECTION = exports.ATOM = exports.SPECIAL = exports.INF = exports._INFINITY = exports.INFINITY = exports.NAN = exports.BOOL = exports.NULL = exports.OBJ = exports.ARR = exports.NUM = exports.STR = void 0;
    exports.STR = 1;
    exports.NUM = 2;
    exports.ARR = 4;
    exports.OBJ = 8;
    exports.NULL = 16;
    exports.BOOL = 32;
    exports.NAN = 64;
    exports.INFINITY = 128;
    exports._INFINITY = 256;
    exports.INF = exports.INFINITY | exports._INFINITY;
    exports.SPECIAL = exports.NULL | exports.BOOL | exports.INF | exports.NAN;
    exports.ATOM = exports.STR | exports.NUM | exports.SPECIAL;
    exports.COLLECTION = exports.ARR | exports.OBJ;
    exports.ALL = exports.ATOM | exports.COLLECTION;
    exports.Allow = { STR: exports.STR, NUM: exports.NUM, ARR: exports.ARR, OBJ: exports.OBJ, NULL: exports.NULL, BOOL: exports.BOOL, NAN: exports.NAN, INFINITY: exports.INFINITY, _INFINITY: exports._INFINITY, INF: exports.INF, SPECIAL: exports.SPECIAL, ATOM: exports.ATOM, COLLECTION: exports.COLLECTION, ALL: exports.ALL };
    exports.default = exports.Allow;
  }
});

// node_modules/partial-json/dist/index.js
var require_dist = __commonJS({
  "node_modules/partial-json/dist/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Allow = exports.MalformedJSON = exports.PartialJSON = exports.parseJSON = exports.parse = void 0;
    var options_1 = require_options();
    Object.defineProperty(exports, "Allow", { enumerable: true, get: function() {
      return options_1.Allow;
    } });
    __exportStar(require_options(), exports);
    var PartialJSON = class extends Error {
    };
    exports.PartialJSON = PartialJSON;
    var MalformedJSON = class extends Error {
    };
    exports.MalformedJSON = MalformedJSON;
    function parseJSON(jsonString, allowPartial = options_1.Allow.ALL) {
      if (typeof jsonString !== "string") {
        throw new TypeError(`expecting str, got ${typeof jsonString}`);
      }
      if (!jsonString.trim()) {
        throw new Error(`${jsonString} is empty`);
      }
      return _parseJSON(jsonString.trim(), allowPartial);
    }
    exports.parseJSON = parseJSON;
    var _parseJSON = (jsonString, allow) => {
      const length = jsonString.length;
      let index = 0;
      const markPartialJSON = (msg) => {
        throw new PartialJSON(`${msg} at position ${index}`);
      };
      const throwMalformedError = (msg) => {
        throw new MalformedJSON(`${msg} at position ${index}`);
      };
      const parseAny = () => {
        skipBlank();
        if (index >= length)
          markPartialJSON("Unexpected end of input");
        if (jsonString[index] === '"')
          return parseStr();
        if (jsonString[index] === "{")
          return parseObj();
        if (jsonString[index] === "[")
          return parseArr();
        if (jsonString.substring(index, index + 4) === "null" || options_1.Allow.NULL & allow && length - index < 4 && "null".startsWith(jsonString.substring(index))) {
          index += 4;
          return null;
        }
        if (jsonString.substring(index, index + 4) === "true" || options_1.Allow.BOOL & allow && length - index < 4 && "true".startsWith(jsonString.substring(index))) {
          index += 4;
          return true;
        }
        if (jsonString.substring(index, index + 5) === "false" || options_1.Allow.BOOL & allow && length - index < 5 && "false".startsWith(jsonString.substring(index))) {
          index += 5;
          return false;
        }
        if (jsonString.substring(index, index + 8) === "Infinity" || options_1.Allow.INFINITY & allow && length - index < 8 && "Infinity".startsWith(jsonString.substring(index))) {
          index += 8;
          return Infinity;
        }
        if (jsonString.substring(index, index + 9) === "-Infinity" || options_1.Allow._INFINITY & allow && 1 < length - index && length - index < 9 && "-Infinity".startsWith(jsonString.substring(index))) {
          index += 9;
          return -Infinity;
        }
        if (jsonString.substring(index, index + 3) === "NaN" || options_1.Allow.NAN & allow && length - index < 3 && "NaN".startsWith(jsonString.substring(index))) {
          index += 3;
          return NaN;
        }
        return parseNum();
      };
      const parseStr = () => {
        const start = index;
        let escape = false;
        index++;
        while (index < length && (jsonString[index] !== '"' || escape && jsonString[index - 1] === "\\")) {
          escape = jsonString[index] === "\\" ? !escape : false;
          index++;
        }
        if (jsonString.charAt(index) == '"') {
          try {
            return JSON.parse(jsonString.substring(start, ++index - Number(escape)));
          } catch (e) {
            throwMalformedError(String(e));
          }
        } else if (options_1.Allow.STR & allow) {
          try {
            return JSON.parse(jsonString.substring(start, index - Number(escape)) + '"');
          } catch (e) {
            return JSON.parse(jsonString.substring(start, jsonString.lastIndexOf("\\")) + '"');
          }
        }
        markPartialJSON("Unterminated string literal");
      };
      const parseObj = () => {
        index++;
        skipBlank();
        const obj = {};
        try {
          while (jsonString[index] !== "}") {
            skipBlank();
            if (index >= length && options_1.Allow.OBJ & allow)
              return obj;
            const key = parseStr();
            skipBlank();
            index++;
            try {
              const value = parseAny();
              obj[key] = value;
            } catch (e) {
              if (options_1.Allow.OBJ & allow)
                return obj;
              else
                throw e;
            }
            skipBlank();
            if (jsonString[index] === ",")
              index++;
          }
        } catch (e) {
          if (options_1.Allow.OBJ & allow)
            return obj;
          else
            markPartialJSON("Expected '}' at end of object");
        }
        index++;
        return obj;
      };
      const parseArr = () => {
        index++;
        const arr = [];
        try {
          while (jsonString[index] !== "]") {
            arr.push(parseAny());
            skipBlank();
            if (jsonString[index] === ",") {
              index++;
            }
          }
        } catch (e) {
          if (options_1.Allow.ARR & allow) {
            return arr;
          }
          markPartialJSON("Expected ']' at end of array");
        }
        index++;
        return arr;
      };
      const parseNum = () => {
        if (index === 0) {
          if (jsonString === "-")
            throwMalformedError("Not sure what '-' is");
          try {
            return JSON.parse(jsonString);
          } catch (e) {
            if (options_1.Allow.NUM & allow)
              try {
                return JSON.parse(jsonString.substring(0, jsonString.lastIndexOf("e")));
              } catch (e2) {
              }
            throwMalformedError(String(e));
          }
        }
        const start = index;
        if (jsonString[index] === "-")
          index++;
        while (jsonString[index] && ",]}".indexOf(jsonString[index]) === -1)
          index++;
        if (index == length && !(options_1.Allow.NUM & allow))
          markPartialJSON("Unterminated number literal");
        try {
          return JSON.parse(jsonString.substring(start, index));
        } catch (e) {
          if (jsonString.substring(start, index) === "-")
            markPartialJSON("Not sure what '-' is");
          try {
            return JSON.parse(jsonString.substring(start, jsonString.lastIndexOf("e")));
          } catch (e2) {
            throwMalformedError(String(e2));
          }
        }
      };
      const skipBlank = () => {
        while (index < length && " \n\r	".includes(jsonString[index])) {
          index++;
        }
      };
      return parseAny();
    };
    var parse = parseJSON;
    exports.parse = parse;
  }
});

// src/index.ts
import { launchEnvironmentOf } from "@deepseek-ai/dsh-launch-environment";
import { credentialRef as credentialRef2 } from "@deepseek-ai/dsh-credentials";
import {
  LlmError as LlmError4,
  resolveImageAttachmentAccess
} from "@deepseek-ai/dsh-llm";

// src/contracts.ts
var PROVIDER_ID = "dsh-openkodo";
var DISPLAY_NAME = "DSH OpenKodo";
var SDK_PROVIDER_ID = "openkodo";
var DEFAULT_BASE_URL = "https://api.openkodo.ai/v1";
var SETTINGS_NAMESPACE = "llm-openkodo";
var PROFILE_ENTRY_ID = "openkodo";
function modelSettingsKey(model) {
  return model.id;
}
function assertProxyURL(raw) {
  const value = raw?.trim() ?? "";
  if (!value) return "";
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("OpenKodo: proxy address must be a valid URL");
  }
  if (!["http:", "https:", "socks5:"].includes(url.protocol)) {
    throw new Error("OpenKodo: proxy address must use http://, https:// or socks5://");
  }
  if (!url.hostname || url.port === "0" || url.pathname !== "" && url.pathname !== "/" || url.search || url.hash) {
    throw new Error("OpenKodo: proxy address must contain a host and optional port, without a path, query or fragment");
  }
  try {
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
  } catch {
    throw new Error("OpenKodo: proxy credentials contain invalid URL encoding");
  }
  return url.href;
}
var USAGE_DISPLAY_MODES = ["auto", "always", "off"];
var DEFAULT_USAGE_DISPLAY = "auto";
var USAGE_PILL_STYLES = ["badge", "concentric", "fill", "bars", "rings"];
var DEFAULT_USAGE_PILL_STYLE = "badge";
var DEFAULT_USAGE_PILL_BORDER = true;
var DEFAULT_SHOW_MODEL_BADGE = true;
var KODO_PLANS = ["lite", "go", "pro", "max"];
var DEFAULT_KODO_PLAN = "go";
var KODO_PLAN_CODE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/;
function isKodoPlanCode(value) {
  return typeof value === "string" && KODO_PLAN_CODE_PATTERN.test(value);
}
var KODO_PLAN_INFO = {
  lite: { priceUsd: 4.99, monthlyUsd: 60, fiveHourUsd: 9, weeklyUsd: 18 },
  go: { priceUsd: 9.9, monthlyUsd: 120, fiveHourUsd: 18, weeklyUsd: 36 },
  pro: { priceUsd: 19.9, monthlyUsd: 250, fiveHourUsd: 37.5, weeklyUsd: 75 },
  // Legacy tier: the gateway no longer sells it, kept so a saved selection still resolves.
  max: { priceUsd: 99, monthlyUsd: 1250, fiveHourUsd: 400, weeklyUsd: 625 }
};
function isKodoPlan(value) {
  return typeof value === "string" && KODO_PLANS.includes(value);
}
var FALLBACK_KODO_PLAN_OFFERS = ["lite", "go", "pro"].map((code) => ({
  code,
  name: `${code[0].toUpperCase()}${code.slice(1)}`,
  priceUsd: KODO_PLAN_INFO[code].priceUsd
}));
function accountPlanOf(account, fallback = DEFAULT_KODO_PLAN) {
  return account?.plan && isKodoPlan(account.plan) ? account.plan : fallback;
}
function accountPlanCodeOf(account, fallback = DEFAULT_KODO_PLAN) {
  return account?.plan && isKodoPlanCode(account.plan) ? account.plan : fallback;
}
var MAX_ACCOUNTS = 20;
var MAX_THINKING_BUDGET_TOKENS = 1e6;
var REASONING_CHOICE_PATTERN = /^(?:off|minimal|low|medium|high|xhigh|max|budget:(?:[1-9]\d{0,5}|1000000))$/;
function budgetChoice(tokens) {
  return { id: `budget:${tokens}`, name: `${tokens.toLocaleString("en-US")} tokens` };
}
var ACCOUNT_REF_PREFIX = "DSH_OPENKODO_ACCOUNT_";
var DEFAULT_ACCOUNT_REF = "OPENKODO_API_KEY";
var ACCOUNT_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
function accountRefOf(settings) {
  return settings.apiKeyEnv || DEFAULT_ACCOUNT_REF;
}
function moveAccountFirst(accounts, ref) {
  const index = accounts.findIndex((account) => account.apiKeyEnv === ref);
  return index <= 0 ? accounts : [accounts[index], ...accounts.slice(0, index), ...accounts.slice(index + 1)];
}
function accountsOf(settings) {
  const ref = accountRefOf(settings);
  if (settings.accounts?.length === 0) return [];
  const accounts = settings.accounts ?? [];
  return accounts.some((account) => account.apiKeyEnv === ref) ? moveAccountFirst(accounts, ref) : [
    { id: `legacy:${ref}`, name: "", apiKeyEnv: ref },
    ...accounts
  ];
}
function assertAccounts(accounts, selectedRef) {
  if (accounts == null) return;
  if (!Array.isArray(accounts) || accounts.length > MAX_ACCOUNTS || accounts.length === MAX_ACCOUNTS && selectedRef && !accounts.some((account) => account.apiKeyEnv === selectedRef)) {
    throw new Error(`OpenKodo supports at most ${MAX_ACCOUNTS} accounts, including the selected reference`);
  }
  const ids = /* @__PURE__ */ new Set();
  const refs = /* @__PURE__ */ new Set();
  for (const account of accounts) {
    if (!account || typeof account.id !== "string" || !account.id || account.id.length > 128 || account.id.startsWith("legacy:") && account.id !== `legacy:${account.apiKeyEnv}` || typeof account.name !== "string" || !account.name.trim() && account.id !== `legacy:${account.apiKeyEnv}` || account.name.length > 80 || typeof account.apiKeyEnv !== "string" || !ACCOUNT_REF_PATTERN.test(account.apiKeyEnv) || account.plan !== void 0 && !isKodoPlanCode(account.plan) || ids.has(account.id) || refs.has(account.apiKeyEnv)) throw new Error("Invalid or duplicate OpenKodo account");
    ids.add(account.id);
    refs.add(account.apiKeyEnv);
  }
}
var KODO_PROTOCOLS = ["openai-completions", "openai-responses", "anthropic-messages"];
function isKodoProtocol(value) {
  return typeof value === "string" && KODO_PROTOCOLS.includes(value);
}
var DEFAULT_RETRY_MODE = "normal";
var DEFAULT_RETRY_MAX_RETRIES = 5;
var DEFAULT_RETRY_INITIAL_DELAY_MS = 500;
var DEFAULT_RETRY_MAX_DELAY_MS = 3e5;
var DEFAULT_RETRY_JITTER_RATIO = 0.1;
var DEFAULT_RETRYABLE_CODES = ["EMPTY_RESPONSE", "RATE_LIMIT", "SERVER", "TIMEOUT", "TRANSPORT"];
function defaultKodoRetryPolicy() {
  return {
    mode: DEFAULT_RETRY_MODE,
    maxRetries: DEFAULT_RETRY_MAX_RETRIES,
    retryableCodes: [...DEFAULT_RETRYABLE_CODES],
    backoff: {
      initialDelayMs: DEFAULT_RETRY_INITIAL_DELAY_MS,
      maxDelayMs: DEFAULT_RETRY_MAX_DELAY_MS,
      jitterRatio: DEFAULT_RETRY_JITTER_RATIO
    }
  };
}
var PRICE_RATES = ["input", "output", "cacheRead", "cacheWrite"];
function priceRate(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function parseKodoModelPrice(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const row = value;
  const rates = PRICE_RATES.map((key) => priceRate(row[key]));
  if (rates.some((rate) => rate === void 0)) return void 0;
  const price = { input: rates[0], output: rates[1], cacheRead: rates[2], cacheWrite: rates[3] };
  const peak = priceRate(row.peakFactor);
  if (peak !== void 0 && peak > 1) price.peakFactor = peak;
  if (Array.isArray(row.tiers) && row.tiers.length > 0) {
    const tiers = [];
    for (const entry of row.tiers) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return price;
      const tier = entry;
      const tierRates = PRICE_RATES.map((key) => priceRate(tier[key]));
      const threshold = tier.inputTokensAbove;
      if (tierRates.some((rate) => rate === void 0) || typeof threshold !== "number" || !Number.isSafeInteger(threshold) || threshold <= 0) return price;
      tiers.push({
        inputTokensAbove: threshold,
        input: tierRates[0],
        output: tierRates[1],
        cacheRead: tierRates[2],
        cacheWrite: tierRates[3]
      });
    }
    price.tiers = tiers;
  }
  if (row.list !== void 0) {
    const list = row.list;
    if (list && typeof list === "object" && !Array.isArray(list)) {
      const raw = list;
      const input = priceRate(raw.input), output = priceRate(raw.output), cacheRead = priceRate(raw.cacheRead);
      if (input !== void 0 && output !== void 0) {
        price.list = { input, output, ...cacheRead === void 0 || cacheRead === 0 ? {} : { cacheRead } };
      }
    }
  }
  const discount = priceRate(row.discountPercent);
  if (discount !== void 0 && discount > 0 && discount <= 100) price.discountPercent = discount;
  if (typeof row.freeUntil === "string" && row.freeUntil.length <= 64 && Number.isFinite(Date.parse(row.freeUntil))) {
    price.freeUntil = row.freeUntil;
  }
  return price;
}
var INPUT_MODALITIES = ["text", "image", "audio", "video", "pdf"];
function normalizeInputModalities(value) {
  if (!Array.isArray(value)) return void 0;
  const declared = new Set(value.filter((item) => typeof item === "string").map((item) => item.trim().toLowerCase().split(";")[0]).map((item) => item.startsWith("image/") ? "image" : item.startsWith("audio/") ? "audio" : item.startsWith("video/") ? "video" : item === "application/pdf" ? "pdf" : item.startsWith("text/") ? "text" : item));
  const ordered = INPUT_MODALITIES.filter((modality) => declared.has(modality));
  return ordered.length === 0 ? void 0 : ordered;
}
function validReleaseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function isModelEnabled(model, modelVisibility) {
  if (model.configurationMissing) return false;
  const key = modelSettingsKey(model);
  const enabled = modelVisibility && Object.hasOwn(modelVisibility, key) ? modelVisibility[key] : void 0;
  return typeof enabled === "boolean" ? enabled : !model.deprecated;
}
function isModelInPlan(modelId, plan, allowances) {
  if (!allowances?.enforced || plan === void 0) return true;
  const included = allowances.caps[plan.toLowerCase()];
  if (included === void 0) return true;
  const gated = Object.values(allowances.caps).some((row) => Object.hasOwn(row, modelId));
  return !gated || Object.hasOwn(included, modelId);
}
function isNewModel(model, now = Date.now()) {
  if (model.deprecated || !validReleaseDate(model.releaseDate)) return false;
  const days = Math.floor(now / 864e5) - Date.parse(model.releaseDate) / 864e5;
  return days >= 0 && days < 7;
}
function sortModels(models, now = Date.now()) {
  const rank = (model) => model.deprecated ? 2 : isNewModel(model, now) ? 0 : 1;
  return [...models].sort((a, b) => rank(a) - rank(b) || (isNewModel(a, now) && isNewModel(b, now) ? b.releaseDate.localeCompare(a.releaseDate) : 0));
}
function textField(value, max = 128) {
  return typeof value === "string" && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
}
function stringList(value, max, itemMax = 64) {
  if (!Array.isArray(value) || value.length > max) return void 0;
  if (!value.every((item) => textField(item, itemMax))) return void 0;
  return value;
}
function parseKodoModels(value) {
  if (!Array.isArray(value)) throw new Error("Invalid OpenKodo model list");
  return value.map((entry) => {
    if (!entry || typeof entry !== "object") throw new Error("Invalid OpenKodo model");
    const row = entry;
    if (typeof row.id !== "string" || !row.id) throw new Error("Missing OpenKodo model id");
    const model = { id: row.id };
    if (typeof row.name === "string") model.name = row.name;
    for (const key of ["contextWindow", "maxTokens"]) {
      if (typeof row[key] === "number" && Number.isSafeInteger(row[key]) && row[key] > 0) model[key] = row[key];
    }
    if (row.reasoningBudget !== null && typeof row.reasoningBudget === "object") {
      const { min, max } = row.reasoningBudget;
      if (typeof min === "number" && Number.isSafeInteger(min) && min > 0 && typeof max === "number" && Number.isSafeInteger(max) && max >= min) model.reasoningBudget = { min, max };
    }
    if (Array.isArray(row.reasoningChoices) && row.reasoningChoices.length <= 32) {
      const choices = /* @__PURE__ */ new Map();
      for (const choice of row.reasoningChoices) {
        if (textField(choice?.id, 32) && REASONING_CHOICE_PATTERN.test(choice.id) && textField(choice.name, 64)) {
          choices.set(choice.id, { id: choice.id, name: choice.name });
        }
      }
      model.reasoningChoices = [...choices.values()];
    }
    const efforts = stringList(row.reasoningEfforts, 16, 32);
    if (efforts !== void 0 && efforts.length > 0) model.reasoningEfforts = efforts;
    if (typeof row.deprecated === "boolean") model.deprecated = row.deprecated;
    if (typeof row.configurationMissing === "boolean") model.configurationMissing = row.configurationMissing;
    if (validReleaseDate(row.releaseDate)) model.releaseDate = row.releaseDate;
    const modalities = normalizeInputModalities(row.inputModalities);
    if (modalities !== void 0) model.inputModalities = modalities;
    if (row.protocol !== void 0) {
      if (!isKodoProtocol(row.protocol)) throw new Error("Invalid OpenKodo model protocol");
      model.protocol = row.protocol;
    }
    const price = parseKodoModelPrice(row.price);
    if (price !== void 0) model.price = price;
    if (textField(row.family, 64)) model.family = row.family;
    const capabilities = stringList(row.capabilities, 32);
    if (capabilities !== void 0 && capabilities.length > 0) model.capabilities = capabilities;
    return model;
  });
}
function parseKodoModelCatalog(value) {
  if (!value || typeof value !== "object") throw new Error("Invalid OpenKodo model catalog");
  const catalog = value;
  if (typeof catalog.stale !== "boolean" || catalog.error !== void 0 && typeof catalog.error !== "string") {
    throw new Error("Invalid OpenKodo model catalog status");
  }
  return {
    models: parseKodoModels(catalog.models),
    stale: catalog.stale,
    ...catalog.error === void 0 ? {} : { error: catalog.error },
    ...catalog.sources === void 0 ? {} : { sources: parseSources(catalog.sources) }
  };
}
function parseSources(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo catalog sources");
  const sources = value;
  const parse = (value2) => {
    if (!value2 || typeof value2 !== "object" || Array.isArray(value2)) throw new Error("Invalid OpenKodo catalog source status");
    const source = value2;
    if (source.updatedAt !== void 0 && (typeof source.updatedAt !== "number" || !Number.isSafeInteger(source.updatedAt) || source.updatedAt < 0 || source.updatedAt > 864e13)) {
      throw new Error("Invalid OpenKodo catalog source timestamp");
    }
    if (source.error !== void 0 && typeof source.error !== "string") throw new Error("Invalid OpenKodo catalog source error");
    if (source.warning !== void 0 && typeof source.warning !== "string") throw new Error("Invalid OpenKodo catalog source warning");
    return {
      ...source.updatedAt === void 0 ? {} : { updatedAt: source.updatedAt },
      ...source.error === void 0 ? {} : { error: source.error },
      ...source.warning === void 0 ? {} : { warning: source.warning }
    };
  };
  return { account: parse(sources.account), public: parse(sources.public) };
}
function parseConnectionProbeInput(value) {
  if (value === void 0 || value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid connection probe input");
  const row = value;
  const allowed = ["baseURL", "proxyURL"];
  if (Object.keys(row).some((key) => !allowed.includes(key))) throw new Error("Invalid connection probe input");
  const result = {};
  for (const key of ["baseURL", "proxyURL"]) {
    if (row[key] !== void 0) {
      if (typeof row[key] !== "string" || row[key].length > 2048) throw new Error(`Invalid probe ${key}`);
      result[key] = row[key];
    }
  }
  return result;
}
function parseProbeEndpointResult(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid probe endpoint result");
  const row = value;
  if (typeof row.ok !== "boolean" || typeof row.latencyMs !== "number" || !Number.isSafeInteger(row.latencyMs) || row.latencyMs < 0) {
    throw new Error("Invalid probe endpoint result");
  }
  if (row.url !== void 0 && (typeof row.url !== "string" || row.url.length > 2048)) throw new Error("Invalid probe url");
  if (row.status !== void 0 && (typeof row.status !== "number" || !Number.isSafeInteger(row.status) || row.status <= 0)) {
    throw new Error("Invalid probe status");
  }
  if (row.modelCount !== void 0 && (typeof row.modelCount !== "number" || !Number.isSafeInteger(row.modelCount) || row.modelCount < 0)) {
    throw new Error("Invalid probe modelCount");
  }
  if (row.error !== void 0 && (typeof row.error !== "string" || row.error.length > 1024)) throw new Error("Invalid probe error");
  return {
    ok: row.ok,
    latencyMs: row.latencyMs,
    ...row.url === void 0 ? {} : { url: row.url },
    ...row.status === void 0 ? {} : { status: row.status },
    ...row.modelCount === void 0 ? {} : { modelCount: row.modelCount },
    ...row.error === void 0 ? {} : { error: row.error }
  };
}
function parseConnectionProbeResult(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid connection probe result");
  const row = value;
  return { models: parseProbeEndpointResult(row.models), usage: parseProbeEndpointResult(row.usage) };
}
var codec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#KodoModelCatalog",
  schema: { parse: parseKodoModelCatalog },
  create: () => ({ parse: parseKodoModelCatalog })
};
var probeInputCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#ConnectionProbeInput",
  schema: { parse: parseConnectionProbeInput },
  create: () => ({ parse: parseConnectionProbeInput })
};
var probeResultCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#ConnectionProbeResult",
  schema: { parse: parseConnectionProbeResult },
  create: () => ({ parse: parseConnectionProbeResult })
};
var modelsRemote = {
  package: "dsh-openkodo",
  descriptors: [
    {
      id: "dsh-openkodo#openkodoModels/read",
      service: "openkodoModels",
      namespace: "openkodoModels",
      method: "read",
      invocation: { kind: "direct" },
      parameters: [],
      result: codec
    },
    {
      id: "dsh-openkodo#openkodoModels/probe",
      service: "openkodoModels",
      namespace: "openkodoModels",
      method: "probe",
      invocation: { kind: "direct" },
      parameters: [{ name: "input", wire: "input", source: "json", codec: probeInputCodec }],
      result: probeResultCodec
    }
  ]
};
function parseRequestCredits(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo request credits");
  const row = value;
  if (!finiteNumber(row.used) || row.used < 0 || !finiteNumber(row.remaining) || row.remaining < 0 || typeof row.at !== "number" || !Number.isSafeInteger(row.at) || row.at < 0 || row.at > 864e13) {
    throw new Error("Invalid OpenKodo request credits");
  }
  const credits = { used: row.used, remaining: row.remaining, at: row.at };
  if (row.model !== void 0) {
    if (!textField(row.model, 128)) throw new Error("Invalid OpenKodo request credits model");
    credits.model = row.model;
  }
  if (row.requestId !== void 0) {
    if (!textField(row.requestId, 128)) throw new Error("Invalid OpenKodo request credits request id");
    credits.requestId = row.requestId;
  }
  return credits;
}
function parseAccountSwitch(value) {
  const notice = value;
  if (!notice || typeof notice.fromRef !== "string" || typeof notice.toRef !== "string" || !ACCOUNT_REF_PATTERN.test(notice.fromRef) || !ACCOUNT_REF_PATTERN.test(notice.toRef) || notice.reason !== "quota" && notice.reason !== "rate-limit" && notice.reason !== "credential" || typeof notice.at !== "number" || !Number.isSafeInteger(notice.at) || notice.at < 0 || notice.at > 864e13) throw new Error("Invalid account switch notice");
  return { fromRef: notice.fromRef, toRef: notice.toRef, reason: notice.reason, at: notice.at };
}
function parseFailureFacts(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo failure facts");
  const row = value;
  if (typeof row.retryable !== "boolean" || typeof row.accountScoped !== "boolean" || typeof row.modelScoped !== "boolean" || typeof row.providerUnavailable !== "boolean") {
    throw new Error("Invalid OpenKodo failure facts");
  }
  const facts = {
    retryable: row.retryable,
    accountScoped: row.accountScoped,
    modelScoped: row.modelScoped,
    providerUnavailable: row.providerUnavailable
  };
  if (row.status !== void 0) {
    if (!finiteNumber(row.status) || row.status < 100 || row.status > 599) throw new Error("Invalid OpenKodo failure status");
    facts.status = row.status;
  }
  for (const key of ["upstreamCode", "upstreamMessage", "requestId"]) {
    const text = row[key];
    if (text === void 0) continue;
    if (!textField(text, 512)) throw new Error("Invalid OpenKodo failure " + key);
    facts[key] = text;
  }
  if (row.retryAtMs !== void 0) {
    if (!finiteNumber(row.retryAtMs) || row.retryAtMs < 0) throw new Error("Invalid OpenKodo failure retry time");
    facts.retryAtMs = row.retryAtMs;
  }
  return facts;
}
function parseLastFailure(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo last failure");
  const row = value;
  if (!textField(row.model, 128)) throw new Error("Invalid OpenKodo last failure model");
  if (!textField(row.code, 64)) throw new Error("Invalid OpenKodo last failure code");
  if (!finiteNumber(row.at) || row.at < 0) throw new Error("Invalid OpenKodo last failure time");
  return { ...parseFailureFacts(row), model: row.model, code: row.code, at: row.at };
}
function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}
function parseUsageWindow(value, label3) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid OpenKodo ${label3} window`);
  const row = value;
  if (row.status !== "ok" && row.status !== "rate-limited" || !finiteNumber(row.percent) || row.percent < 0 || row.percent > 100) {
    throw new Error(`Invalid OpenKodo ${label3} window`);
  }
  const window = { status: row.status, percent: row.percent };
  if (row.resetsAt !== void 0) {
    if (typeof row.resetsAt !== "string" || !Number.isFinite(Date.parse(row.resetsAt))) {
      throw new Error(`Invalid OpenKodo ${label3} reset time`);
    }
    window.resetsAt = row.resetsAt;
  }
  if (row.used !== void 0) {
    if (!finiteNumber(row.used) || row.used < 0) throw new Error(`Invalid OpenKodo ${label3} usage`);
    window.used = row.used;
  }
  if (row.limit !== void 0) {
    if (!finiteNumber(row.limit) || row.limit <= 0) throw new Error(`Invalid OpenKodo ${label3} cap`);
    window.limit = row.limit;
  }
  return window;
}
function parseRequestWindow(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo request window");
  const row = value;
  if (!Number.isSafeInteger(row.used) || row.used < 0 || !Number.isSafeInteger(row.limit) || row.limit <= 0 || !finiteNumber(row.percent) || row.percent < 0 || row.percent > 100) {
    throw new Error("Invalid OpenKodo request window");
  }
  const window = { used: row.used, limit: row.limit, percent: row.percent };
  if (row.model !== void 0) {
    if (!textField(row.model, 128)) throw new Error("Invalid OpenKodo request window model");
    window.model = row.model;
  }
  if (row.resetsAt !== void 0) {
    if (typeof row.resetsAt !== "string" || !Number.isFinite(Date.parse(row.resetsAt))) {
      throw new Error("Invalid OpenKodo request window reset time");
    }
    window.resetsAt = row.resetsAt;
  }
  return window;
}
function parsePeriodTotals(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo period totals");
  const row = value;
  const read = (key) => {
    const field = row[key];
    if (!finiteNumber(field) || field < 0) throw new Error("Invalid OpenKodo period " + key);
    return field;
  };
  return { requests: read("requests"), inputTokens: read("inputTokens"), outputTokens: read("outputTokens") };
}
function allowanceNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function isWalletAccount(usage) {
  return (usage?.balance ?? 0) > 0;
}
function planOfferName(value) {
  const raw = typeof value === "string" ? value : value && typeof value === "object" && !Array.isArray(value) ? value.en ?? Object.values(value)[0] : void 0;
  if (typeof raw !== "string") return void 0;
  const name2 = raw.trim();
  return name2.length > 0 && name2.length <= 64 ? name2 : void 0;
}
function parseKodoAllowances(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const caps = {};
  const requests = {};
  const capsSource = source.model_allowances;
  if (capsSource && typeof capsSource === "object" && !Array.isArray(capsSource)) {
    for (const [tier, models] of Object.entries(capsSource)) {
      if (!models || typeof models !== "object" || Array.isArray(models)) continue;
      const row = {};
      for (const [model, micros4] of Object.entries(models)) {
        const amount = allowanceNumber(micros4);
        if (amount !== void 0 && amount > 0) row[model] = amount / 1e6;
      }
      if (Object.keys(row).length > 0) caps[tier] = row;
    }
  }
  const requestsSource = source.model_requests;
  if (requestsSource && typeof requestsSource === "object" && !Array.isArray(requestsSource)) {
    for (const [tier, models] of Object.entries(requestsSource)) {
      if (!models || typeof models !== "object" || Array.isArray(models)) continue;
      const row = {};
      for (const [model, counts] of Object.entries(models)) {
        if (!counts || typeof counts !== "object" || Array.isArray(counts)) continue;
        const fiveHour = allowanceNumber(counts.five_hour);
        const monthly = allowanceNumber(counts.monthly);
        if (fiveHour === void 0 && monthly === void 0) continue;
        row[model] = { ...fiveHour === void 0 ? {} : { fiveHour }, ...monthly === void 0 ? {} : { monthly } };
      }
      if (Object.keys(row).length > 0) requests[tier] = row;
    }
  }
  const enforced = source.allowances_enforced === true && Object.keys(caps).length > 0;
  const offers = [];
  const seen = /* @__PURE__ */ new Set();
  if (Array.isArray(source.plans)) {
    source.plans.forEach((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return;
      const row = item;
      if (row.is_active === false || row.coming_soon === true) return;
      if (typeof row.code !== "string" || !isKodoPlanCode(row.code) || seen.has(row.code)) return;
      const name2 = planOfferName(row.name);
      const cents = allowanceNumber(row.price_cents);
      if (name2 === void 0 || cents === void 0) return;
      const order = typeof row.sort_order === "number" && Number.isFinite(row.sort_order) ? row.sort_order : Number.POSITIVE_INFINITY;
      seen.add(row.code);
      offers.push({ offer: { code: row.code, name: name2, priceUsd: cents / 100 }, order, index });
    });
  }
  offers.sort((a, b) => a.order - b.order || a.index - b.index);
  const plans = offers.map((row) => row.offer);
  return { enforced, caps, requests, ...plans.length > 0 ? { plans } : {} };
}
function parseKodoUsage(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo usage response");
  const source = value;
  const result = {};
  if (source.source !== void 0) {
    if (typeof source.source !== "string" || source.source.length === 0 || source.source.length > 128) {
      throw new Error("Invalid OpenKodo usage source");
    }
    result.source = source.source;
  }
  if (source.lastSwitch !== void 0) {
    result.lastSwitch = parseAccountSwitch(source.lastSwitch);
  }
  if (source.plan !== void 0) {
    if (!textField(source.plan, 64)) throw new Error("Invalid OpenKodo usage plan");
    result.plan = source.plan;
  }
  if (source.planCode !== void 0) {
    if (!textField(source.planCode, 64)) throw new Error("Invalid OpenKodo usage plan code");
    result.planCode = source.planCode;
  }
  for (const key of ["rolling", "weekly", "monthly"]) {
    result[key] = parseUsageWindow(source[key], key);
  }
  if (source.balance !== void 0) {
    if (!finiteNumber(source.balance) || source.balance < 0) throw new Error("Invalid OpenKodo usage balance");
    result.balance = source.balance;
  }
  if (source.requests !== void 0) result.requests = parseRequestWindow(source.requests);
  if (source.modelWindows !== void 0) {
    if (!Array.isArray(source.modelWindows) || source.modelWindows.length > 64) {
      throw new Error("Invalid OpenKodo model windows");
    }
    result.modelWindows = source.modelWindows.map(parseRequestWindow);
  }
  if (source.requests5h !== void 0) {
    const row = source.requests5h;
    if (!row || typeof row !== "object" || !Number.isSafeInteger(row.used) || row.used < 0 || !Number.isSafeInteger(row.limit) || row.limit <= 0) {
      throw new Error("Invalid OpenKodo request counters");
    }
    result.requests5h = { used: row.used, limit: row.limit };
  }
  if (source.periodEnd !== void 0) {
    if (typeof source.periodEnd !== "string" || !Number.isFinite(Date.parse(source.periodEnd))) {
      throw new Error("Invalid OpenKodo period end");
    }
    result.periodEnd = source.periodEnd;
  }
  if (source.period !== void 0) result.period = parsePeriodTotals(source.period);
  if (source.lastRequest !== void 0) result.lastRequest = parseRequestCredits(source.lastRequest);
  if (source.lastFailure !== void 0) result.lastFailure = parseLastFailure(source.lastFailure);
  return result;
}
function parseSessionTokens(row, label3) {
  const tokens = {};
  for (const key of ["inputTokens", "outputTokens", "cacheReadTokens", "cacheWriteTokens"]) {
    const amount = row[key];
    if (!Number.isSafeInteger(amount) || amount < 0) throw new Error(`Invalid OpenKodo session usage ${label3}`);
    tokens[key] = amount;
  }
  return tokens;
}
function parseKodoSessionUsage(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid OpenKodo session usage");
  const row = value;
  const sessionId = parseSessionId(row.sessionId);
  if (!Array.isArray(row.turns) || row.turns.length > 1e5 || row.requests !== row.turns.length) {
    throw new Error("Invalid OpenKodo session usage turns");
  }
  const declared = parseSessionTokens(row, "totals");
  const totals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  const turns = [];
  for (const raw of row.turns) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid OpenKodo session usage turn");
    const turn = raw;
    if (!textField(turn.model, 512)) throw new Error("Invalid OpenKodo session usage model");
    const tokens = parseSessionTokens(turn, "turn");
    totals.inputTokens += tokens.inputTokens;
    totals.outputTokens += tokens.outputTokens;
    totals.cacheReadTokens += tokens.cacheReadTokens;
    totals.cacheWriteTokens += tokens.cacheWriteTokens;
    turns.push({ model: turn.model, ...tokens });
  }
  if (totals.inputTokens !== declared.inputTokens || totals.outputTokens !== declared.outputTokens || totals.cacheReadTokens !== declared.cacheReadTokens || totals.cacheWriteTokens !== declared.cacheWriteTokens) {
    throw new Error("Invalid OpenKodo session usage totals");
  }
  return { sessionId, requests: turns.length, ...totals, turns };
}
var usageCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#KodoUsage",
  schema: { parse: parseKodoUsage },
  create: () => ({ parse: parseKodoUsage })
};
var allowancesCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#KodoAllowances",
  schema: { parse: parseKodoAllowances },
  create: () => ({ parse: parseKodoAllowances })
};
var sessionUsageCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#KodoSessionUsage",
  schema: { parse: parseKodoSessionUsage },
  create: () => ({ parse: parseKodoSessionUsage })
};
var usageSessionIdCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#UsageSessionId",
  schema: { parse: parseSessionId },
  create: () => ({ parse: parseSessionId })
};
var parseRef = (value) => {
  if (typeof value !== "string" || !ACCOUNT_REF_PATTERN.test(value)) throw new Error("Invalid account reference");
  return value;
};
var refCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#AccountRef",
  schema: { parse: parseRef },
  create: () => ({ parse: parseRef })
};
var usageRemote = {
  package: "dsh-openkodo",
  descriptors: [{
    id: "dsh-openkodo#openkodoUsage/read",
    service: "openkodoUsage",
    namespace: "openkodoUsage",
    method: "read",
    invocation: { kind: "direct" },
    parameters: [],
    result: usageCodec
  }, {
    id: "dsh-openkodo#openkodoUsage/readAccount",
    service: "openkodoUsage",
    namespace: "openkodoUsage",
    method: "readAccount",
    invocation: { kind: "direct" },
    parameters: [{ name: "ref", wire: "ref", source: "json", codec: refCodec }],
    result: usageCodec
  }, {
    id: "dsh-openkodo#openkodoUsage/readAllowances",
    service: "openkodoUsage",
    namespace: "openkodoUsage",
    method: "readAllowances",
    invocation: { kind: "direct" },
    parameters: [],
    result: allowancesCodec
  }, {
    id: "dsh-openkodo#openkodoUsage/readSessionUsage",
    service: "openkodoUsage",
    namespace: "openkodoUsage",
    method: "readSessionUsage",
    invocation: { kind: "direct" },
    parameters: [{ name: "sessionId", wire: "sessionId", source: "json", codec: usageSessionIdCodec }],
    result: sessionUsageCodec
  }]
};
function parseAccountCommand(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid account command");
  const row = value;
  const fields2 = {
    add: ["kind", "id", "name", "key"],
    remove: ["kind", "ref"],
    select: ["kind", "ref"],
    rename: ["kind", "ref", "name"],
    "replace-key": ["kind", "ref", "key"],
    move: ["kind", "ref", "toIndex"],
    "auto-switch": ["kind", "value"],
    "set-plan": ["kind", "ref", "plan"]
  };
  const optionalFields = {
    add: ["plan"]
  };
  if (typeof row.kind !== "string" || !Object.hasOwn(fields2, row.kind) || Object.keys(row).some((key) => !fields2[row.kind].includes(key) && !(optionalFields[row.kind]?.includes(key) ?? false)) || fields2[row.kind].some((key) => !Object.hasOwn(row, key))) throw new Error("Invalid account command");
  if ("ref" in row && (typeof row.ref !== "string" || !ACCOUNT_REF_PATTERN.test(row.ref))) throw new Error("Invalid account reference");
  if ("name" in row && (typeof row.name !== "string" || !row.name.trim() || row.name.trim().length > 80)) throw new Error("Invalid account name");
  if ("key" in row && (typeof row.key !== "string" || !row.key.trim())) throw new Error("Missing account credential");
  if (row.kind === "add" && (typeof row.id !== "string" || !/^[a-f0-9]{32}$/.test(row.id))) throw new Error("Invalid account operation ID");
  if (row.kind === "add" && row.plan !== void 0 && !isKodoPlanCode(row.plan)) throw new Error("Invalid account plan");
  if (row.kind === "move" && (!Number.isInteger(row.toIndex) || row.toIndex < 0)) throw new Error("Invalid account position");
  if (row.kind === "auto-switch" && typeof row.value !== "boolean") throw new Error("Invalid account switch");
  if (row.kind === "set-plan" && !isKodoPlanCode(row.plan)) throw new Error("Invalid account plan");
  return { ...row };
}
function parseResult(value) {
  if (value !== "applied" && value !== "rejected" && value !== "unknown") throw new Error("Invalid account command result");
  return value;
}
function parseSessionId(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) throw new Error("Invalid session ID");
  return value;
}
function parseSessionAccount(value) {
  if (value === null || typeof value !== "object") throw new Error("Invalid session account");
  const { ref, notice } = value;
  return { ref: parseRef(ref), ...notice === void 0 ? {} : { notice: parseAccountSwitch(notice) } };
}
var sessionIdCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#SessionId",
  schema: { parse: parseSessionId },
  create: () => ({ parse: parseSessionId })
};
var sessionAccountCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#SessionAccount",
  schema: { parse: parseSessionAccount },
  create: () => ({ parse: parseSessionAccount })
};
var sessionParameter = { name: "sessionId", wire: "sessionId", source: "json", codec: sessionIdCodec };
var commandCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#AccountCommand",
  schema: { parse: parseAccountCommand },
  create: () => ({ parse: parseAccountCommand })
};
var resultCodec = {
  mode: "strict",
  typeSymbol: "dsh-openkodo#AccountCommandResult",
  schema: { parse: parseResult },
  create: () => ({ parse: parseResult })
};
var accountsRemote = {
  package: "dsh-openkodo",
  descriptors: [{
    id: "dsh-openkodo#openkodoAccounts/execute",
    service: "openkodoAccounts",
    namespace: "openkodoAccounts",
    method: "execute",
    invocation: { kind: "direct" },
    parameters: [{ name: "command", wire: "command", source: "json", codec: commandCodec }],
    result: resultCodec
  }, {
    id: "dsh-openkodo#openkodoAccounts/readSession",
    service: "openkodoAccounts",
    namespace: "openkodoAccounts",
    method: "readSession",
    invocation: { kind: "direct" },
    parameters: [sessionParameter],
    result: sessionAccountCodec
  }, {
    id: "dsh-openkodo#openkodoAccounts/selectSession",
    service: "openkodoAccounts",
    namespace: "openkodoAccounts",
    method: "selectSession",
    invocation: { kind: "direct" },
    parameters: [sessionParameter, { name: "ref", wire: "ref", source: "json", codec: refCodec }],
    result: sessionAccountCodec
  }]
};
var kodoRemote = {
  package: "dsh-openkodo",
  descriptors: [...usageRemote.descriptors, ...modelsRemote.descriptors, ...accountsRemote.descriptors]
};
var DEFAULT_MAX_REQUEST_IMAGE_BYTES = 20 * 1024 * 1024;
var DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET = 2048 * 2048;
var DEFAULT_REQUEST_IMAGE_MAX_BYTES = 1024 * 1024;

// src/pricing.ts
var MICROS_PER_DOLLAR = 1e6;
var PEAK_WINDOWS_UTC_MINUTES = [[60, 240], [360, 600]];
var CHINESE_PUBLIC_HOLIDAYS = /* @__PURE__ */ new Set([
  "2026-01-01",
  "2026-01-02",
  "2026-02-16",
  "2026-02-17",
  "2026-02-18",
  "2026-02-19",
  "2026-02-20",
  "2026-02-23",
  "2026-04-06",
  "2026-05-01",
  "2026-05-04",
  "2026-05-05",
  "2026-06-19",
  "2026-09-25",
  "2026-10-01",
  "2026-10-02",
  "2026-10-05",
  "2026-10-06",
  "2026-10-07",
  "2027-01-01",
  "2027-02-05",
  "2027-02-08",
  "2027-02-09",
  "2027-02-10",
  "2027-02-11",
  "2027-02-12",
  "2027-04-05",
  "2027-05-03",
  "2027-05-04",
  "2027-05-05",
  "2027-06-09",
  "2027-09-15",
  "2027-10-01",
  "2027-10-04",
  "2027-10-05",
  "2027-10-06",
  "2027-10-07"
]);
function micros(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : void 0;
}
function listMicros(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function usd(value) {
  return value === void 0 ? 0 : value / MICROS_PER_DOLLAR;
}
function standardRate(row, offpeakField, field) {
  return micros(row[offpeakField]) ?? listMicros(row[field]);
}
function isFreeTariff(price) {
  return price !== void 0 && price.input === 0 && price.output === 0;
}
function freeUntilMs(price) {
  if (price?.freeUntil === void 0) return void 0;
  const ms = Date.parse(price.freeUntil);
  return Number.isFinite(ms) ? ms : void 0;
}
function isCurrentlyFree(price, nowMs = Date.now()) {
  if (isFreeTariff(price)) return true;
  const until = freeUntilMs(price);
  return until !== void 0 && Number.isFinite(nowMs) && until > nowMs;
}
function isPeakTime(nowMs = Date.now()) {
  if (!Number.isFinite(nowMs)) return false;
  const at = new Date(nowMs);
  if (!Number.isFinite(at.getTime())) return false;
  const day = at.getUTCDay();
  if (day === 0 || day === 6) return false;
  if (CHINESE_PUBLIC_HOLIDAYS.has(at.toISOString().slice(0, 10))) return false;
  const minute = at.getUTCHours() * 60 + at.getUTCMinutes();
  return PEAK_WINDOWS_UTC_MINUTES.some(([start, end]) => minute >= start && minute < end);
}
function readModelCost(row) {
  const input = standardRate(row, "offpeak_input_price_micros_per_mtok", "input_price_micros_per_mtok");
  const output = standardRate(row, "offpeak_output_price_micros_per_mtok", "output_price_micros_per_mtok");
  if (input === void 0 || output === void 0) return void 0;
  const cacheRead = standardRate(row, "offpeak_cached_input_price_micros_per_mtok", "cached_input_price_micros_per_mtok");
  const cacheWrite = standardRate(row, "offpeak_cache_write_price_micros_per_mtok", "cache_write_price_micros_per_mtok");
  const price = {
    input: usd(input),
    output: usd(output),
    cacheRead: usd(cacheRead),
    cacheWrite: usd(cacheWrite)
  };
  const peakInput = micros(row.input_price_micros_per_mtok);
  if (peakInput !== void 0 && input > 0 && peakInput > input) price.peakFactor = Math.round(peakInput / input * 100) / 100;
  const listInput = micros(row.list_offpeak_input_price_micros_per_mtok) ?? listMicros(row.list_input_price_micros_per_mtok);
  const listOutput = micros(row.list_offpeak_output_price_micros_per_mtok) ?? listMicros(row.list_output_price_micros_per_mtok);
  if (listInput !== void 0 && listOutput !== void 0) {
    const list = { input: usd(listInput), output: usd(listOutput) };
    const listCacheRead = micros(row.list_offpeak_cached_input_price_micros_per_mtok) ?? listMicros(row.list_cached_input_price_micros_per_mtok);
    if (listCacheRead !== void 0 && listCacheRead > 0) list.cacheRead = usd(listCacheRead);
    if (list.input !== price.input || list.output !== price.output || list.cacheRead !== void 0 && list.cacheRead !== price.cacheRead) {
      price.list = list;
    }
  }
  const discount = row.discount_percent;
  if (typeof discount === "number" && Number.isFinite(discount) && discount > 0 && discount <= 100) {
    price.discountPercent = discount;
  }
  const freeUntil = row.free_until;
  if (typeof freeUntil === "string" && freeUntil.length <= 64 && Number.isFinite(Date.parse(freeUntil))) {
    price.freeUntil = freeUntil;
  }
  const threshold = row.high_rate_threshold_tokens;
  const highInput = micros(row.high_input_price_micros_per_mtok);
  const highOutput = micros(row.high_output_price_micros_per_mtok);
  if (typeof threshold === "number" && Number.isSafeInteger(threshold) && threshold > 0 && highInput !== void 0 && highOutput !== void 0) {
    const tier = {
      inputTokensAbove: threshold,
      input: usd(highInput),
      output: usd(highOutput),
      cacheRead: usd(micros(row.high_cached_input_price_micros_per_mtok)),
      cacheWrite: usd(micros(row.high_cache_write_price_micros_per_mtok))
    };
    price.tiers = [tier];
  }
  return price;
}

// src/quota-estimate.ts
var QUOTA_WORKLOAD_TOKENS = {
  chat: { input: 800, cacheRead: 4e3, output: 350 },
  coding: { input: 1e3, cacheRead: 44e3, output: 450 },
  agent: { input: 2e3, cacheRead: 12e4, output: 900 }
};
var STANDARD_REQUEST_TOKENS = { input: 1e4, cacheRead: 9e4, output: 500 };
var STANDARD_REQUESTS_PER_POOL = 5e4;
var TYPICAL_REQUEST_TOKENS = QUOTA_WORKLOAD_TOKENS.coding;
function estimateRequestCostUsd(price, tokens = TYPICAL_REQUEST_TOKENS, nowMs = Date.now()) {
  if (!price || isCurrentlyFree(price, nowMs)) return void 0;
  const cacheWrite = tokens.cacheWrite ?? 0;
  const totalInput = tokens.input + tokens.cacheRead + cacheWrite;
  let rates = price;
  for (const tier of price.tiers ?? []) {
    if (totalInput > tier.inputTokensAbove) rates = tier;
  }
  const cacheReadRate = rates.cacheRead > 0 ? rates.cacheRead : rates.input;
  const cacheWriteRate = rates.cacheWrite > 0 ? rates.cacheWrite : rates.input;
  const factor = price.peakFactor !== void 0 && isPeakTime(nowMs) ? price.peakFactor : 1;
  const usd2 = factor * (tokens.input * rates.input + tokens.cacheRead * cacheReadRate + cacheWrite * cacheWriteRate + tokens.output * rates.output) / 1e6;
  return Number.isFinite(usd2) && usd2 > 0 ? usd2 : void 0;
}
function estimateModelMultiplier(price, monthlyUsd, nowMs = Date.now()) {
  const requestUsd = estimateRequestCostUsd(price, STANDARD_REQUEST_TOKENS, nowMs);
  if (requestUsd === void 0 || !Number.isFinite(monthlyUsd) || monthlyUsd <= 0) return void 0;
  const multiplier = requestUsd * STANDARD_REQUESTS_PER_POOL / monthlyUsd;
  return Number.isFinite(multiplier) && multiplier > 0 ? multiplier : void 0;
}
function formatQuotaMultiplier(value) {
  if (!Number.isFinite(value) || value <= 0) return "";
  if (value < 0.01) return "<0.01\xD7";
  if (value < 9.995) return `${value.toFixed(2)}\xD7`;
  if (value < 99.95) return `${value.toFixed(1)}\xD7`;
  return `${Math.round(value)}\xD7`;
}

// src/model-badge.ts
var FREE_CATALOG_BADGE = {
  text: {
    en: "Free",
    zh: "\u514D\u8D39",
    ja: "\u7121\u6599",
    ko: "\uBB34\uB8CC",
    de: "Kostenlos",
    fr: "Gratuit",
    es: "Gratis"
  },
  tone: "free"
};
function resolveActiveKodoPlan(settings) {
  const fallback = isKodoPlan(settings.kodoPlan) ? settings.kodoPlan : DEFAULT_KODO_PLAN;
  return accountPlanOf(accountsOf(settings)[0], fallback);
}
function resolveActiveKodoPlanCode(settings) {
  const fallback = isKodoPlanCode(settings.kodoPlan) ? settings.kodoPlan : DEFAULT_KODO_PLAN;
  return accountPlanCodeOf(accountsOf(settings)[0], fallback);
}
function resolveModelCatalogBadge(input) {
  const nowMs = input.nowMs ?? Date.now();
  if (isCurrentlyFree(input.model.price, nowMs)) return FREE_CATALOG_BADGE;
  const pool = KODO_PLAN_INFO[input.plan]?.monthlyUsd ?? KODO_PLAN_INFO[DEFAULT_KODO_PLAN].monthlyUsd;
  const multiplier = estimateModelMultiplier(input.model.price, pool, nowMs);
  if (multiplier === void 0) return void 0;
  const text = formatQuotaMultiplier(multiplier);
  if (text === "") return void 0;
  const peakActive = input.model.price?.peakFactor !== void 0 && isPeakTime(nowMs);
  return { text, tone: multiplier >= 10 || peakActive ? "warning" : "neutral" };
}

// node_modules/openkodo-pi-ai/dist/utils/event-stream.js
var FifoQueue = class {
  incoming = [];
  outgoing = [];
  get length() {
    return this.incoming.length + this.outgoing.length;
  }
  enqueue(value) {
    this.incoming.push(value);
  }
  dequeue() {
    if (this.outgoing.length === 0) {
      while (this.incoming.length > 0) {
        this.outgoing.push(this.incoming.pop());
      }
    }
    return this.outgoing.pop();
  }
};
var EventStream = class {
  queue = new FifoQueue();
  waiting = new FifoQueue();
  done = false;
  finalResultPromise;
  resolveFinalResult;
  isComplete;
  extractResult;
  constructor(isComplete, extractResult) {
    this.isComplete = isComplete;
    this.extractResult = extractResult;
    this.finalResultPromise = new Promise((resolve2) => {
      this.resolveFinalResult = resolve2;
    });
  }
  push(event) {
    if (this.done)
      return;
    if (this.isComplete(event)) {
      this.done = true;
      this.resolveFinalResult(this.extractResult(event));
    }
    const waiter = this.waiting.dequeue();
    if (waiter) {
      waiter({ value: event, done: false });
    } else {
      this.queue.enqueue(event);
    }
  }
  end(result) {
    this.done = true;
    if (result !== void 0) {
      this.resolveFinalResult(result);
    }
    while (this.waiting.length > 0) {
      const waiter = this.waiting.dequeue();
      waiter({ value: void 0, done: true });
    }
  }
  async *[Symbol.asyncIterator]() {
    while (true) {
      if (this.queue.length > 0) {
        yield this.queue.dequeue();
      } else if (this.done) {
        return;
      } else {
        const result = await new Promise((resolve2) => this.waiting.enqueue(resolve2));
        if (result.done)
          return;
        yield result.value;
      }
    }
  }
  result() {
    return this.finalResultPromise;
  }
};
var AssistantMessageEventStream = class extends EventStream {
  #startedAt = Date.now();
  #startedAtMonotonic = performance.now();
  constructor() {
    super((event) => event.type === "done" || event.type === "error", (event) => {
      if (event.type === "done") {
        return event.message;
      } else if (event.type === "error") {
        return event.error;
      }
      throw new Error("Unexpected event type for final result");
    });
  }
  push(event) {
    if (event.type === "done")
      this.#time(event.message);
    else if (event.type === "error")
      this.#time(event.error);
    super.push(event);
  }
  end(result) {
    if (result !== void 0)
      this.#time(result);
    super.end(result);
  }
  #time(message) {
    if (this.done || message.durationMs !== void 0 || message.timestamp < this.#startedAt)
      return;
    message.durationMs = Math.max(0, Math.round(performance.now() - this.#startedAtMonotonic));
  }
};

// node_modules/openkodo-pi-ai/dist/api/lazy.js
function createSetupErrorMessage(model, error, timestamp, stopReason) {
  return {
    role: "assistant",
    content: [],
    api: model.api,
    provider: model.provider,
    model: model.id,
    usage: {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      totalTokens: 0,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
    },
    stopReason,
    errorMessage: error instanceof Error ? error.message : String(error),
    timestamp
  };
}
function hasResult(source) {
  return typeof source.result === "function";
}
async function forwardStream(target, source, observer, observeResult) {
  let result;
  for await (const event of source) {
    target.push(event);
    observer?.onEvent?.(event);
    if (event.type === "done")
      result = event.message;
    else if (event.type === "error")
      result = event.error;
  }
  if (hasResult(source))
    result = await source.result();
  target.end(result);
  observeResult(result);
}
function lazyStream(model, setup, observer, signal) {
  const startedAt = Date.now();
  const outer = new AssistantMessageEventStream();
  let observedResult = false;
  const observeResult = (result) => {
    if (observedResult)
      return;
    observedResult = true;
    observer?.onResult?.(result);
  };
  setup().then((inner) => forwardStream(outer, inner, observer, observeResult)).catch((error) => {
    const reason = signal?.aborted ? "aborted" : "error";
    const message = createSetupErrorMessage(model, error, startedAt, reason);
    const event = { type: "error", reason, error: message };
    outer.push(event);
    observer?.onEvent?.(event);
    outer.end(message);
    observeResult(message);
  });
  return outer;
}

// node_modules/openkodo-pi-ai/dist/utils/diagnostics.js
function formatThrownValue(value) {
  if (value instanceof Error)
    return value.message || value.name;
  if (typeof value === "string")
    return value;
  return String(value);
}
function appendAssistantMessageDiagnostic(message, diagnostic) {
  message.diagnostics = [...message.diagnostics ?? [], diagnostic];
}

// node_modules/openkodo-pi-ai/dist/utils/models-error.js
var ModelsError = class extends Error {
  code;
  constructor(code, message, options) {
    super(withCauseDetail(message, options?.cause), options);
    this.name = "ModelsError";
    this.code = code;
  }
};
function withCauseDetail(message, cause) {
  if (cause === void 0 || cause === null)
    return message;
  const detail = formatThrownValue(cause).trim();
  if (!detail || message.includes(detail))
    return message;
  return `${message}: ${detail}`;
}

// node_modules/openkodo-pi-ai/dist/auth/resolve.js
var DEFAULT_OAUTH_MINIMUM_VALIDITY_MS = 5 * 60 * 1e3;

// node_modules/openkodo-pi-ai/dist/utils/text.js
function contentText(content, separator = "\n") {
  if (typeof content === "string")
    return content;
  return content.filter((block) => block.type === "text").map((block) => block.text).join(separator);
}
function getSystemMessageText(message) {
  const parts = [contentText(message.content)];
  for (const text of Object.values(message.sections ?? {})) {
    if (text !== null)
      parts.push(text);
  }
  return parts.filter((part) => part.length > 0).join("\n\n");
}
function renderSystemMessageUpdate(message) {
  const parts = [];
  const text = contentText(message.content);
  if (text.length > 0)
    parts.push(text);
  for (const [name2, value] of Object.entries(message.sections ?? {})) {
    parts.push(value === null ? `Removed system prompt section "${name2}".` : `Updated system prompt section "${name2}":

${value}`);
  }
  return parts.join("\n\n");
}
function ownedSlice(text, start, end = text.length) {
  return `${text.slice(start, end)} `.slice(0, -1);
}

// node_modules/openkodo-pi-ai/dist/utils/version.js
var PI_AI_VERSION = "1.10.0";

// node_modules/openkodo-pi-ai/dist/utils/identity.js
var NVIDIA_NIM_HOST = "integrate.api.nvidia.com";
var OPENCODE_HOST = "opencode.ai";
function getClientVersion(identity) {
  return identity?.version ?? PI_AI_VERSION;
}
function runtimeDescription() {
  if (typeof process === "undefined")
    return void 0;
  const versions = process.versions;
  if (versions?.bun)
    return `bun/${versions.bun}`;
  if (versions?.node)
    return `node/${process.version}`;
  return void 0;
}
function formatUserAgent(identity) {
  const mode = identity?.userAgent ?? "detailed";
  if (typeof mode === "object")
    return mode.custom;
  if (mode === "short")
    return "pi";
  const product = `pi/${getClientVersion(identity)}`;
  const runtime = runtimeDescription();
  return runtime ? `${product} (${process.platform}; ${runtime}; ${process.arch})` : `${product} (browser)`;
}
function matchesHost(baseUrl, expectedHost) {
  try {
    return new URL(baseUrl).hostname === expectedHost;
  } catch {
    return false;
  }
}
function isOpenRouter(target) {
  return target.provider === "openrouter" || target.baseUrl.includes("openrouter.ai");
}
function isNvidiaNim(target) {
  return target.provider === "nvidia" || matchesHost(target.baseUrl, NVIDIA_NIM_HOST);
}
function isOpenCode(target) {
  return target.provider === "opencode" || target.provider === "opencode-go" || matchesHost(target.baseUrl, OPENCODE_HOST);
}
function getAttributionHeaders(target, identity) {
  const attribution = identity?.attribution;
  if (!attribution)
    return {};
  const { name: name2, url, categories } = attribution;
  if (isOpenRouter(target)) {
    return {
      "HTTP-Referer": url,
      "X-OpenRouter-Title": name2,
      ...categories === void 0 || categories.length === 0 ? {} : { "X-OpenRouter-Categories": categories.join(",") }
    };
  }
  if (isNvidiaNim(target))
    return { "X-BILLING-INVOKE-ORIGIN": name2.charAt(0).toUpperCase() + name2.slice(1) };
  if (isOpenCode(target))
    return { "x-opencode-client": name2 };
  return {};
}
function getIdentityHeaders(target, identity) {
  return { "User-Agent": formatUserAgent(identity), ...getAttributionHeaders(target, identity) };
}

// node_modules/openkodo-pi-ai/dist/utils/model-operations.js
function getModelType(model) {
  return model.type ?? "chat";
}
function isModelType(model, type) {
  return getModelType(model) === type;
}
function imageErrorResult(model, error, aborted = false) {
  return {
    api: model.api,
    provider: model.provider,
    model: model.id,
    output: [],
    stopReason: aborted ? "aborted" : "error",
    errorMessage: error instanceof Error ? error.message : String(error),
    timestamp: Date.now()
  };
}
function classifierErrorResult(model, error, aborted = false) {
  return {
    api: model.api,
    provider: model.provider,
    model: model.id,
    answers: {},
    stopReason: aborted ? "aborted" : "error",
    errorMessage: error instanceof Error ? error.message : String(error),
    timestamp: Date.now()
  };
}

// node_modules/openkodo-pi-ai/dist/utils/transcript.js
function createInitialSystemMessage(systemPrompt, tools) {
  const hasSystemPrompt = systemPrompt !== void 0 && systemPrompt.length > 0;
  const hasTools = tools !== void 0 && tools.length > 0;
  if (!hasSystemPrompt && !hasTools)
    return void 0;
  return {
    role: "system",
    content: systemPrompt ?? "",
    ...hasTools ? { toolsAdded: tools } : {},
    timestamp: 0
  };
}
function normalizeContext(context) {
  const initialMessage = createInitialSystemMessage(context.systemPrompt, context.tools);
  const messages = initialMessage ? [initialMessage, ...context.messages] : context.messages;
  return { messages };
}
function isSystemMessage(message) {
  return message.role === "system";
}
function getInitialSystemMessage(messages) {
  const first2 = messages[0];
  return first2 && isSystemMessage(first2) ? first2 : void 0;
}
function getCurrentTools(messages) {
  const tools = /* @__PURE__ */ new Map();
  for (const message of messages) {
    if (!isSystemMessage(message))
      continue;
    for (const tool of message.toolsRemoved ?? [])
      tools.delete(tool.name);
    for (const tool of message.toolsAdded ?? [])
      tools.set(tool.name, tool);
  }
  return [...tools.values()];
}
function getCurrentSystemMessage(messages) {
  const content = [];
  const sections = /* @__PURE__ */ new Map();
  let timestamp;
  for (const message of messages) {
    if (!isSystemMessage(message))
      continue;
    timestamp ??= message.timestamp;
    const text = contentText(message.content);
    if (text.length > 0)
      content.push(text);
    for (const [name2, value] of Object.entries(message.sections ?? {})) {
      if (value === null)
        sections.delete(name2);
      else
        sections.set(name2, value);
    }
  }
  const tools = getCurrentTools(messages);
  if (timestamp === void 0 && tools.length === 0)
    return void 0;
  return {
    role: "system",
    content: content.join("\n\n"),
    ...sections.size > 0 ? { sections: Object.fromEntries(sections) } : {},
    ...tools.length > 0 ? { toolsAdded: tools } : {},
    timestamp: timestamp ?? 0
  };
}
function collapseSystemMessages(context) {
  const head = getCurrentSystemMessage(context.messages);
  const messages = context.messages.filter((message) => message.role !== "system");
  return { messages: head ? [head, ...messages] : messages };
}
function resolveTranscript(context, supportsMidConvoSystemMessages) {
  return supportsMidConvoSystemMessages ? context : collapseSystemMessages(context);
}
function getDeclaredTools(messages) {
  const definitions = /* @__PURE__ */ new Map();
  for (const message of messages) {
    if (!isSystemMessage(message))
      continue;
    for (const tool of message.toolsAdded ?? [])
      definitions.set(tool.name, tool);
  }
  return [...definitions.values()];
}
function findLastNonAdditiveToolChange(systemMessages) {
  const declared = /* @__PURE__ */ new Set();
  let last = -1;
  for (let index = 0; index < systemMessages.length; index++) {
    const message = systemMessages[index];
    if ((message.toolsRemoved?.length ?? 0) > 0)
      last = index;
    for (const tool of message.toolsAdded ?? []) {
      if (declared.has(tool.name))
        last = index;
      declared.add(tool.name);
    }
  }
  return last;
}
function resolveTranscriptTools(messages, support) {
  const systemMessages = messages.filter(isSystemMessage);
  if (support === "none") {
    return { requestTools: getCurrentTools(systemMessages), foldedSystemMessages: systemMessages.length };
  }
  if (support === "changes")
    return { requestTools: [], foldedSystemMessages: 0 };
  const folded = Math.max(getInitialSystemMessage(messages) ? 1 : 0, findLastNonAdditiveToolChange(systemMessages) + 1);
  return { requestTools: getCurrentTools(systemMessages.slice(0, folded)), foldedSystemMessages: folded };
}

// node_modules/openkodo-pi-ai/dist/models.js
var KNOWN_MODEL_TYPES = { chat: true, image: true, classifier: true };
function hasKnownModelType(model) {
  return Object.hasOwn(KNOWN_MODEL_TYPES, getModelType(model));
}
function createProvider(input) {
  const single = input.api && typeof input.api.stream === "function" ? input.api : void 0;
  const byApi = single || !input.api ? void 0 : input.api;
  const images = input.images;
  const classifiers = input.classifiers;
  const streams = single ? [single] : Object.values(byApi ?? {}).filter((entry) => entry !== void 0);
  const imageImplementations = Object.values(images ?? {}).filter((entry) => entry !== void 0);
  const classifierImplementations = Object.values(classifiers ?? {}).filter((entry) => entry !== void 0);
  if (streams.length === 0 && imageImplementations.length === 0 && classifierImplementations.length === 0) {
    throw new Error(`Provider ${input.id}: at least one of "api", "images", or "classifiers" is required.`);
  }
  const baselineModels = input.models;
  const fetchModels = input.fetchModels;
  const chatModelsOf = (models) => models.filter((model) => isModelType(model, "chat"));
  let allModels = baselineModels;
  let chatModels = chatModelsOf(allModels);
  const setDynamicModels = (dynamicModels) => {
    const merged = [...baselineModels];
    const indexByKey = /* @__PURE__ */ new Map();
    const keyOf = (model) => `${getModelType(model)}\0${model.id}`;
    merged.forEach((model, index) => {
      const key = keyOf(model);
      if (!indexByKey.has(key))
        indexByKey.set(key, index);
    });
    for (const model of dynamicModels) {
      const key = keyOf(model);
      const index = indexByKey.get(key);
      if (index !== void 0) {
        merged[index] = model;
      } else {
        indexByKey.set(key, merged.length);
        merged.push(model);
      }
    }
    allModels = merged;
    chatModels = chatModelsOf(merged);
  };
  const apiFor = (model) => single ?? byApi?.[model.api];
  const dispatch = (model, run, signal) => {
    const streams2 = apiFor(model);
    if (!streams2) {
      return lazyStream(model, async () => {
        throw new ModelsError("stream", `Provider ${input.id} has no API implementation for "${model.api}"`);
      }, void 0, signal);
    }
    return run(streams2);
  };
  const provider = {
    id: input.id,
    name: input.name ?? input.id,
    baseUrl: input.baseUrl,
    headers: input.headers,
    auth: input.auth,
    getModels: () => chatModels,
    getAllModels: () => allModels,
    refreshModels: fetchModels ? async (context) => {
      if (context.stored) {
        const restored = context.stored.models.filter((model) => model.provider === input.id).map((model) => model);
        if (!await context.publish({
          update: () => setDynamicModels(restored)
        })) {
          return;
        }
      }
      if (!context.allowNetwork || context.signal.aborted)
        return;
      const fetched = await fetchModels(context);
      if (context.signal.aborted)
        return;
      const refreshed = fetched.filter(hasKnownModelType);
      await context.publish({
        persist: { models: refreshed, checkedAt: Date.now() },
        update: () => setDynamicModels(refreshed)
      });
    } : void 0,
    filterModels: input.filterModels,
    filterAllModels: input.filterAllModels,
    stream: (model, context, options) => dispatch(model, (streams2) => streams2.stream(model, context, options), options?.signal),
    streamSimple: (model, context, options) => dispatch(model, (streams2) => streams2.streamSimple(model, context, options), options?.signal)
  };
  if (streams.some((entry) => entry.fetchDeferred !== void 0)) {
    provider.fetchDeferred = (model, handle, options) => lazyStream(model, async () => {
      const implementation = apiFor(model);
      if (!implementation?.fetchDeferred) {
        throw new ModelsError("provider", `Provider ${input.id} does not support deferred responses for "${model.api}"`);
      }
      return implementation.fetchDeferred(model, handle, options);
    }, void 0, options?.signal);
  }
  if (streams.some((entry) => entry.cancelDeferred !== void 0)) {
    provider.cancelDeferred = async (model, handle, options) => {
      const implementation = apiFor(model);
      if (!implementation?.cancelDeferred) {
        throw new ModelsError("provider", `Provider ${input.id} cannot cancel deferred responses for "${model.api}"`);
      }
      await implementation.cancelDeferred(model, handle, options);
    };
  }
  if (images && imageImplementations.length > 0) {
    provider.generateImages = async (model, context, options) => {
      const implementation = images[model.api];
      if (!implementation) {
        return imageErrorResult(model, new ModelsError("provider", `Provider ${input.id} has no image generation implementation for "${model.api}"`));
      }
      return implementation.generateImages(model, context, options);
    };
  }
  if (classifiers && classifierImplementations.length > 0) {
    provider.classify = async (model, context, options) => {
      const implementation = classifiers[model.api];
      if (!implementation) {
        return classifierErrorResult(model, new ModelsError("provider", `Provider ${input.id} has no classifier implementation for "${model.api}"`));
      }
      return implementation.classify(model, context, options);
    };
  }
  return provider;
}
function calculateCost(model, usage) {
  const inputTokens = usage.input + usage.cacheRead + usage.cacheWrite;
  let rates = model.cost;
  let matchedThreshold = -1;
  for (const tier of model.cost.tiers ?? []) {
    if (inputTokens > tier.inputTokensAbove && tier.inputTokensAbove > matchedThreshold) {
      rates = tier;
      matchedThreshold = tier.inputTokensAbove;
    }
  }
  const longWrite = usage.cacheWrite1h ?? 0;
  const shortWrite = usage.cacheWrite - longWrite;
  const imageRate = model.cost.imageOutput;
  const imageTokens = imageRate === void 0 ? 0 : Math.min(usage.output, usage.imageOutput ?? usage.output);
  usage.cost.input = rates.input / 1e6 * usage.input;
  usage.cost.output = (rates.output * (usage.output - imageTokens) + (imageRate ?? 0) * imageTokens) / 1e6;
  usage.cost.cacheRead = rates.cacheRead / 1e6 * usage.cacheRead;
  usage.cost.cacheWrite = (rates.cacheWrite * shortWrite + rates.input * 2 * longWrite) / 1e6;
  usage.cost.total = usage.cost.input + usage.cost.output + usage.cost.cacheRead + usage.cost.cacheWrite;
  usage.cost.totalFromProvider = false;
  return usage.cost;
}
var EXTENDED_THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
function getSupportedThinkingLevels(model) {
  if (!model.reasoning)
    return ["off"];
  return EXTENDED_THINKING_LEVELS.filter((level) => {
    const mapped = model.thinkingLevelMap?.[level];
    if (mapped === null)
      return false;
    if (level === "xhigh" || level === "max")
      return mapped !== void 0;
    return true;
  });
}
function clampThinkingLevel(model, level) {
  const availableLevels = getSupportedThinkingLevels(model);
  if (availableLevels.includes(level))
    return level;
  const requestedIndex = EXTENDED_THINKING_LEVELS.indexOf(level);
  if (requestedIndex === -1)
    return availableLevels[0] ?? "off";
  for (let i = requestedIndex; i < EXTENDED_THINKING_LEVELS.length; i++) {
    const candidate = EXTENDED_THINKING_LEVELS[i];
    if (availableLevels.includes(candidate))
      return candidate;
  }
  for (let i = requestedIndex - 1; i >= 0; i--) {
    const candidate = EXTENDED_THINKING_LEVELS[i];
    if (availableLevels.includes(candidate))
      return candidate;
  }
  return availableLevels[0] ?? "off";
}

// node_modules/openkodo-pi-ai/dist/utils/provider-env.js
var procEnvCache = null;
function getBunSandboxEnvValue(name2) {
  if (typeof process === "undefined" || !process.versions?.bun || Object.keys(process.env).length > 0) {
    return void 0;
  }
  if (procEnvCache === null) {
    procEnvCache = /* @__PURE__ */ new Map();
    try {
      const { readFileSync } = __require("node:fs");
      const data = readFileSync("/proc/self/environ", "utf-8");
      for (const entry of data.split("\0")) {
        const idx = entry.indexOf("=");
        if (idx > 0) {
          procEnvCache.set(entry.slice(0, idx), entry.slice(idx + 1));
        }
      }
    } catch {
    }
  }
  return procEnvCache.get(name2);
}
function getProviderEnvValue(name2, env) {
  return env?.[name2] || (typeof process !== "undefined" ? process.env[name2] : void 0) || getBunSandboxEnvValue(name2) || void 0;
}

// node_modules/openkodo-pi-ai/dist/utils/json-parse.js
var import_partial_json = __toESM(require_dist(), 1);
var VALID_JSON_ESCAPES = /* @__PURE__ */ new Set(['"', "\\", "/", "b", "f", "n", "r", "t"]);
function isControlCharacter(char) {
  const codePoint = char.codePointAt(0);
  return codePoint !== void 0 && codePoint >= 0 && codePoint <= 31;
}
function escapeControlCharacter(char) {
  switch (char) {
    case "\b":
      return "\\b";
    case "\f":
      return "\\f";
    case "\n":
      return "\\n";
    case "\r":
      return "\\r";
    case "	":
      return "\\t";
    default:
      return `\\u${char.codePointAt(0)?.toString(16).padStart(4, "0") ?? "0000"}`;
  }
}
function repairJson(json) {
  let repaired = "";
  let inString = false;
  for (let index = 0; index < json.length; index++) {
    const char = json[index];
    if (!inString) {
      repaired += char;
      if (char === '"') {
        inString = true;
      }
      continue;
    }
    if (char === '"') {
      repaired += char;
      inString = false;
      continue;
    }
    if (char === "\\") {
      const nextChar = json[index + 1];
      if (nextChar === void 0) {
        repaired += "\\\\";
        continue;
      }
      if (nextChar === "u") {
        const unicodeDigits = json.slice(index + 2, index + 6);
        if (/^[0-9a-fA-F]{4}$/.test(unicodeDigits)) {
          repaired += `\\u${unicodeDigits}`;
          index += 5;
          continue;
        }
      }
      if (VALID_JSON_ESCAPES.has(nextChar)) {
        repaired += `\\${nextChar}`;
        index += 1;
        continue;
      }
      repaired += "\\\\";
      continue;
    }
    repaired += isControlCharacter(char) ? escapeControlCharacter(char) : char;
  }
  return repaired;
}
function parseJsonWithRepair(json) {
  try {
    return JSON.parse(json);
  } catch (error) {
    const repairedJson = repairJson(json);
    if (repairedJson !== json) {
      return JSON.parse(repairedJson);
    }
    throw error;
  }
}
function parseToolCallArguments(json) {
  if (!json?.trim())
    return { arguments: {} };
  try {
    const parsed = parseJsonWithRepair(json);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Tool arguments must be a JSON object");
    }
    return { arguments: parsed };
  } catch (error) {
    return {
      arguments: {},
      argumentsError: `${error instanceof Error ? error.message : String(error)}

Received arguments:
${json}`
    };
  }
}

// node_modules/openkodo-pi-ai/dist/utils/streaming-json.js
var MAX_REPORTED_DEPTH = 32;
var ROOT_SLOT = { kind: "root" };
var CREDIT_PER_APPEND = 256;
var CREDIT_PER_CHARACTER = 8;
var MAX_PENDING_SCALAR_LENGTH = 64;
var NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
var NUMBER_WITHOUT_EXPONENT_DIGITS = /^(-?(?:0|[1-9]\d*)(?:\.\d+)?)[eE][+-]?$/;
var LITERALS = [
  ["true", true],
  ["false", false],
  ["null", null]
];
var QUOTE = 34;
var BACKSLASH = 92;
var StreamingJsonParser = class {
  #root = void 0;
  #done = false;
  #stack = [];
  #string = void 0;
  #scalar = "";
  #scalarSlot = void 0;
  /** Sum of `size + 1` over the open path: what a fresh snapshot copies. */
  #pathCost = 0;
  #credit = 0;
  #dirty = false;
  #snapshot = void 0;
  /** Changes of the piece being read. */
  #changes = [];
  /**
   * Read the next piece of text; returns the changes it made, in order. Costs time linear in `text.length`.
   */
  append(text) {
    this.#credit += CREDIT_PER_APPEND + CREDIT_PER_CHARACTER * text.length;
    this.#changes = [];
    if (this.#string !== void 0)
      this.#string.change = void 0;
    let index = 0;
    while (index < text.length && !this.#done) {
      const open = this.#string;
      if (open !== void 0)
        index = this.#readString(open, text, index);
      else if (this.#scalar !== "")
        index = this.#readScalar(text, index);
      else
        this.#structural(text[index++]);
    }
    return this.#changes;
  }
  /**
   * The value of the text read so far: `undefined` before a value starts, otherwise a plain JSON value that never
   * changes afterwards. Returns the previous snapshot while the text read since did not change the value, or while a
   * fresh copy of the open path is not yet paid for (see the module comment).
   */
  snapshot() {
    if (!this.#dirty)
      return this.#snapshot;
    const pending = this.#pendingScalar();
    const cost = this.#pathCost + (pending === void 0 ? 0 : 1);
    if (cost > this.#credit)
      return this.#snapshot;
    this.#credit -= cost;
    this.#dirty = false;
    this.#snapshot = this.#copyOpenPath(pending);
    return this.#snapshot;
  }
  /** Read string characters from `start` until the string ends or the text does; returns the next index. */
  #readString(open, text, start) {
    let runStart = start;
    for (let index = start; index < text.length; index++) {
      const code = text.charCodeAt(index);
      if (open.escape !== "") {
        if (this.#continueEscape(open, text[index])) {
          runStart = index + 1;
          continue;
        }
        runStart = index;
      }
      if (code === QUOTE) {
        if (index > runStart)
          this.#appendString(open, text.slice(runStart, index));
        this.#endString(open);
        return index + 1;
      }
      if (code === BACKSLASH) {
        if (index > runStart)
          this.#appendString(open, text.slice(runStart, index));
        open.escape = "\\";
        runStart = index + 1;
      }
    }
    if (text.length > runStart)
      this.#appendString(open, text.slice(runStart));
    return text.length;
  }
  /** Read number or literal characters from `start` up to the next delimiter; returns the delimiter's index. */
  #readScalar(text, start) {
    let end = start;
    while (end < text.length && !isDelimiter(text[end]))
      end++;
    if (end > start) {
      this.#scalar += text.slice(start, end);
      if (this.#scalarSlot !== void 0)
        this.#dirty = true;
    }
    if (end < text.length)
      this.#endScalar();
    return end;
  }
  /** Handle one character outside strings. */
  #structural(char) {
    switch (char) {
      case " ":
      case "	":
      case "\n":
      case "\r":
        return;
      case '"':
        this.#startString();
        return;
      case "{":
      case "[":
        this.#openContainer(char === "{" ? {} : []);
        return;
      case "}":
      case "]":
        this.#closeContainer();
        return;
      case ":": {
        const frame = this.#stack.at(-1);
        if (frame !== void 0 && !Array.isArray(frame.container) && frame.phase === "colon")
          frame.phase = "value";
        return;
      }
      case ",": {
        const frame = this.#stack.at(-1);
        if (frame !== void 0)
          frame.phase = Array.isArray(frame.container) ? "value" : "key";
        return;
      }
      default:
        this.#scalar = char;
        this.#scalarSlot = this.#valueSlot();
        if (this.#scalarSlot !== void 0)
          this.#dirty = true;
    }
  }
  /** Where a value starting now goes, or `undefined` when this position takes no value. */
  #valueSlot() {
    const frame = this.#stack.at(-1);
    if (frame === void 0)
      return this.#root === void 0 ? ROOT_SLOT : void 0;
    if (Array.isArray(frame.container))
      return { kind: "element", index: frame.container.length };
    if ((frame.phase === "value" || frame.phase === "colon") && frame.key !== void 0) {
      return { kind: "member", key: frame.key };
    }
    return void 0;
  }
  #startString() {
    const frame = this.#stack.at(-1);
    if (frame !== void 0 && !Array.isArray(frame.container) && (frame.phase === "key" || frame.phase === "comma")) {
      this.#string = { target: "key", slot: void 0, text: "", escape: "", path: void 0, change: void 0 };
      return;
    }
    const slot = this.#valueSlot();
    const path = this.#reportedPath(slot);
    this.#string = { target: "value", slot, text: "", escape: "", path, change: void 0 };
    this.#place(slot, "");
    if (path !== void 0)
      this.#string.change = this.#report({ kind: "set", path, value: "" });
  }
  /** The path of a value at `slot` in the innermost open container, when its changes are reported. */
  #reportedPath(slot) {
    if (slot === void 0)
      return void 0;
    if (slot.kind === "root")
      return [];
    const frame = this.#stack.at(-1);
    if (!frame.reportsInside)
      return void 0;
    return [...frame.path, slot.kind === "member" ? slot.key : slot.index];
  }
  #report(change) {
    this.#changes.push(change);
    return change;
  }
  /** Continue an escape with `char`; returns false when `char` is not part of it and must be read normally. */
  #continueEscape(open, char) {
    if (open.escape === "\\") {
      const decoded = SIMPLE_ESCAPES[char];
      if (decoded !== void 0) {
        open.escape = "";
        this.#appendString(open, decoded);
        return true;
      }
      if (char === "u") {
        open.escape = "\\u";
        return true;
      }
      open.escape = "";
      this.#appendString(open, "\\");
      return false;
    }
    if (isHexDigit(char)) {
      open.escape += char;
      if (open.escape.length < 6)
        return true;
      const decoded = String.fromCharCode(Number.parseInt(open.escape.slice(2), 16));
      open.escape = "";
      this.#appendString(open, decoded);
      return true;
    }
    const literal = open.escape;
    open.escape = "";
    this.#appendString(open, literal);
    return false;
  }
  #appendString(open, text) {
    open.text += text;
    if (open.target !== "value")
      return;
    this.#place(open.slot, open.text);
    if (open.path === void 0)
      return;
    const change = open.change;
    if (change !== void 0 && this.#changes.at(-1) === change) {
      if (change.kind === "set")
        change.value = change.value + text;
      else
        change.text += text;
      return;
    }
    open.change = this.#report({ kind: "append", path: open.path, text });
  }
  #endString(open) {
    this.#string = void 0;
    const frame = this.#stack.at(-1);
    if (open.target === "key") {
      if (frame === void 0)
        return;
      frame.key = open.text;
      frame.phase = "colon";
      return;
    }
    this.#valueEnded(frame);
  }
  #endScalar() {
    const token = this.#scalar;
    const slot = this.#scalarSlot;
    this.#scalar = "";
    this.#scalarSlot = void 0;
    const value = scalarValue(token);
    if (value !== void 0) {
      this.#place(slot, value);
      const path = this.#reportedPath(slot);
      if (path !== void 0)
        this.#report({ kind: "set", path, value });
    }
    this.#valueEnded(this.#stack.at(-1));
  }
  /** The value of the unterminated scalar at the end of the text, if it shows. */
  #pendingScalar() {
    const slot = this.#scalarSlot;
    const token = this.#scalar;
    if (slot === void 0 || token === "" || token.length > MAX_PENDING_SCALAR_LENGTH)
      return void 0;
    const value = pendingScalarValue(token);
    return value === void 0 ? void 0 : { slot, value };
  }
  #openContainer(container) {
    const slot = this.#valueSlot();
    const path = this.#reportedPath(slot);
    this.#place(slot, container);
    this.#stack.push({
      container,
      slot,
      path,
      reportsInside: path !== void 0 && path.length < MAX_REPORTED_DEPTH,
      size: 0,
      key: void 0,
      phase: Array.isArray(container) ? "value" : "key"
    });
    this.#pathCost += 1;
    this.#dirty = true;
    if (path !== void 0)
      this.#report({ kind: "set", path, value: Array.isArray(container) ? [] : {} });
  }
  #closeContainer() {
    const frame = this.#stack.pop();
    if (frame === void 0)
      return;
    this.#pathCost -= frame.size + 1;
    this.#dirty = true;
    if (frame.path !== void 0 && !frame.reportsInside) {
      this.#report({ kind: "set", path: frame.path, value: frame.container });
    }
    this.#valueEnded(this.#stack.at(-1));
  }
  /** A value in `frame`, or the root value when there is no frame, has ended. */
  #valueEnded(frame) {
    if (frame === void 0) {
      if (this.#root !== void 0)
        this.#done = true;
      return;
    }
    frame.phase = "comma";
  }
  /** Set the value at `slot` in the open path; nothing for a value in an invalid position. */
  #place(slot, value) {
    if (slot === void 0)
      return;
    this.#dirty = true;
    if (slot.kind === "root") {
      this.#root = value;
      return;
    }
    const frame = this.#stack.at(-1);
    if (slot.kind === "element") {
      const elements = frame.container;
      if (slot.index === elements.length) {
        frame.size++;
        this.#pathCost++;
      }
      elements[slot.index] = value;
      return;
    }
    const members = frame.container;
    if (!Object.hasOwn(members, slot.key)) {
      frame.size++;
      this.#pathCost++;
    }
    setMember(members, slot.key, value);
  }
  /** A fresh snapshot: copies of the open containers, innermost first, each holding the copy of its open child. */
  #copyOpenPath(pending) {
    if (this.#stack.length === 0)
      return pending?.slot.kind === "root" ? pending.value : this.#root;
    let child;
    let childSlot;
    for (let depth = this.#stack.length - 1; depth >= 0; depth--) {
      const frame = this.#stack[depth];
      const copy = Array.isArray(frame.container) ? frame.container.slice() : { ...frame.container };
      if (depth === this.#stack.length - 1 && pending !== void 0)
        setSlot(copy, pending.slot, pending.value);
      if (child !== void 0 && childSlot !== void 0)
        setSlot(copy, childSlot, child);
      child = copy;
      childSlot = frame.slot;
    }
    return childSlot?.kind === "root" ? child : this.#root;
  }
};
var ToolCallArgumentsStream = class {
  #text = "";
  #parser = new StreamingJsonParser();
  #snapshot = void 0;
  #arguments = {};
  /** The raw argument text received so far. */
  get text() {
    return this.#text;
  }
  /** Append a piece of argument text; returns the partial arguments, a new object whenever they changed. */
  append(delta) {
    this.#text += delta;
    this.#parser.append(delta);
    return this.#partial();
  }
  /**
   * Take the provider's complete argument text. When it continues the text so far, returns the missing piece as
   * `delta`; otherwise starts over with `text`. Either way returns the partial arguments of `text`.
   */
  replace(text) {
    if (text.startsWith(this.#text)) {
      const delta = text.slice(this.#text.length);
      return { delta, arguments: delta === "" ? this.#partial() : this.append(delta) };
    }
    this.#text = "";
    this.#parser = new StreamingJsonParser();
    return { delta: void 0, arguments: this.append(text) };
  }
  /** The final arguments: one full parse of the complete text, which reports malformed arguments. */
  finish() {
    return parseToolCallArguments(this.#text);
  }
  #partial() {
    const snapshot = this.#parser.snapshot();
    if (snapshot === this.#snapshot)
      return this.#arguments;
    this.#snapshot = snapshot;
    this.#arguments = typeof snapshot === "object" && snapshot !== null && !Array.isArray(snapshot) ? snapshot : {};
    return this.#arguments;
  }
};
var SIMPLE_ESCAPES = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	"
};
function isDelimiter(char) {
  return char === " " || char === "	" || char === "\n" || char === "\r" || char === "," || char === ":" || char === "{" || char === "}" || char === "[" || char === "]" || char === '"';
}
function isHexDigit(char) {
  return char >= "0" && char <= "9" || char >= "a" && char <= "f" || char >= "A" && char <= "F";
}
function scalarValue(token) {
  for (const [literal, value] of LITERALS)
    if (token === literal)
      return value;
  return NUMBER.test(token) ? Number(token) : void 0;
}
function pendingScalarValue(token) {
  for (const [literal, value] of LITERALS)
    if (literal.startsWith(token))
      return value;
  if (NUMBER.test(token))
    return Number(token);
  const mantissa = NUMBER_WITHOUT_EXPONENT_DIGITS.exec(token);
  return mantissa === null ? void 0 : Number(mantissa[1]);
}
function setSlot(container, slot, value) {
  if (slot.kind === "element")
    container[slot.index] = value;
  else if (slot.kind === "member")
    setMember(container, slot.key, value);
}
function setMember(members, key, value) {
  if (key === "__proto__") {
    Object.defineProperty(members, key, { value, writable: true, enumerable: true, configurable: true });
  } else {
    members[key] = value;
  }
}

// node_modules/openkodo-pi-ai/dist/session-resources.js
var sessionResourceCleanups = /* @__PURE__ */ new Set();
function registerSessionResourceCleanup(cleanup) {
  sessionResourceCleanups.add(cleanup);
  return () => {
    sessionResourceCleanups.delete(cleanup);
  };
}

// node_modules/openkodo-pi-ai/dist/utils/overflow.js
var OVERFLOW_PATTERNS = [
  /prompt (?:is )?too long/i,
  // Anthropic and z.ai token overflow
  /prompt exceeds max length/i,
  // z.ai CN endpoint token overflow
  /(?<![a-z0-9_])request_too_large(?![a-z0-9_])/i,
  // Anthropic request byte-size error code, not a longer identifier
  /decoded body exceeds \d+ bytes/i,
  // OpenCode Go request byte-size limit, sent as HTTP 400
  /input is too long for requested model/i,
  // Amazon Bedrock
  /exceeds the context window/i,
  // OpenAI (Completions & Responses API)
  /exceeds (?:the )?(?:model'?s )?maximum context length(?: of [\d,]+ tokens?|\s*\([\d,]+\))/i,
  // OpenAI-compatible proxies (LiteLLM)
  /context window exceeded/i,
  // LiteLLM pre-call check (ContextWindowExceededError)
  /input token count.*exceeds the maximum/i,
  // Google (Gemini)
  /maximum prompt length is \d+/i,
  // xAI (Grok)
  /reduce the length of the messages/i,
  // Groq
  /maximum context length is \d+ tokens/i,
  // OpenRouter (most backends)
  /exceeds (?:the )?maximum allowed input length of [\d,]+ tokens?/i,
  // OpenRouter/Poolside
  /input \(\d+ tokens\) is longer than the model'?s context length \(\d+ tokens\)/i,
  // Together AI
  /exceeds the limit of \d+/i,
  // GitHub Copilot
  /exceeds the available context size/i,
  // llama.cpp server
  /greater than the context length/i,
  // LM Studio
  /context window exceeds limit/i,
  // MiniMax
  /exceeded model token limit/i,
  // Kimi For Coding
  /too large for model with \d+ maximum context length/i,
  // Mistral
  /prompt has [\d,]+ tokens?, but the configured context size is [\d,]+ tokens?/i,
  // DS4 server
  /model_context_window_exceeded/i,
  // z.ai non-standard finish_reason surfaced as error text
  /prompt too long; exceeded (?:max )?context length/i,
  // Ollama explicit overflow error
  /range of input length should be/i,
  // DashScope / Qwen Token Plan
  /context[_ ]length[_ ]exceeded/i,
  // Generic fallback
  /too many tokens/i,
  // Generic fallback
  /token limit exceeded/i,
  // Generic fallback
  // HTTP 413 means request-size overflow regardless of provider or body text.
  // Match raw SDK errors and formatProviderError's prefix, not a status mentioned in the body.
  /^(?:[\w -]+ API error \(413\):|413(?:\s|:|$))/i
];
var CEREBRAS_BODYLESS_OVERFLOW_PATTERN = /^4(?:00|13)\s*(?:status code)?\s*\(no body\)/i;
var NON_OVERFLOW_PATTERNS = [
  /^(Throttling error|Service unavailable):/i,
  // AWS Bedrock non-overflow errors (human-readable prefixes from formatBedrockError)
  /rate limit/i,
  // Generic rate limiting
  /too many requests/i
  // Generic HTTP 429 style
];
function isContextOverflow(message, contextWindow) {
  if (message.stopReason === "error" && message.errorMessage) {
    const isNonOverflow = NON_OVERFLOW_PATTERNS.some((p) => p.test(message.errorMessage));
    if (!isNonOverflow) {
      if (OVERFLOW_PATTERNS.some((p) => p.test(message.errorMessage))) {
        return true;
      }
      if (message.provider === "cerebras" && CEREBRAS_BODYLESS_OVERFLOW_PATTERN.test(message.errorMessage)) {
        return true;
      }
    }
  }
  if (contextWindow && message.stopReason === "stop") {
    const inputTokens = message.usage.input + message.usage.cacheRead;
    if (inputTokens > contextWindow) {
      return true;
    }
  }
  if (contextWindow && message.stopReason === "length" && message.usage.output === 0) {
    const inputTokens = message.usage.input + message.usage.cacheRead;
    if (inputTokens >= contextWindow * 0.99) {
      return true;
    }
  }
  return false;
}

// node_modules/openkodo-pi-ai/dist/utils/estimate.js
var CHARS_PER_TOKEN = 3.5;
var ESTIMATED_IMAGE_CHARS = 4800;
function calculateContextTokens(usage) {
  return usage.totalTokens || usage.input + usage.output + usage.cacheRead + usage.cacheWrite;
}
function safeJsonStringify(value) {
  try {
    return JSON.stringify(value) ?? "undefined";
  } catch {
    return "[unserializable]";
  }
}
function estimateTextAndImageContentChars(content) {
  if (typeof content === "string")
    return content.length;
  let chars = 0;
  for (const block of content)
    chars += block.type === "text" ? block.text.length : ESTIMATED_IMAGE_CHARS;
  return chars;
}
function estimateTextTokens(text) {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}
function estimateTextAndImageContentTokens(content) {
  return Math.ceil(estimateTextAndImageContentChars(content) / CHARS_PER_TOKEN);
}
function estimateMessageTokens(message) {
  let chars = 0;
  if (message.role === "system") {
    return estimateTextTokens(getSystemMessageText(message)) + estimateToolsTokens(message.toolsAdded) + estimateToolsTokens(message.toolsRemoved);
  }
  if (message.role === "user")
    return estimateTextAndImageContentTokens(message.content);
  if (message.role === "toolResult")
    return estimateTextAndImageContentTokens(message.content);
  for (const block of message.content) {
    if (block.type === "text") {
      chars += block.text.length;
    } else if (block.type === "thinking") {
      chars += block.thinking.length;
    } else {
      chars += block.name.length + safeJsonStringify(block.arguments).length;
    }
  }
  return Math.ceil(chars / CHARS_PER_TOKEN);
}
function getLastAssistantUsageInfo(messages) {
  let latestPrefixTimestamp = Number.NEGATIVE_INFINITY;
  let usageInfo;
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    if (message.role === "assistant") {
      const assistant = message;
      const usageAppliesToPrefix = assistant.timestamp >= latestPrefixTimestamp;
      if (usageAppliesToPrefix && assistant.stopReason !== "aborted" && assistant.stopReason !== "error" && calculateContextTokens(assistant.usage) > 0) {
        usageInfo = { usage: assistant.usage, index: i };
      }
    }
    latestPrefixTimestamp = Math.max(latestPrefixTimestamp, message.timestamp);
  }
  return usageInfo;
}
function estimateContextTokens(context) {
  const messages = "messages" in context ? context.messages : context;
  const usageInfo = getLastAssistantUsageInfo(messages);
  if (usageInfo) {
    const usageTokens = calculateContextTokens(usageInfo.usage);
    let trailingTokens = 0;
    for (let i = usageInfo.index + 1; i < messages.length; i++) {
      trailingTokens += estimateMessageTokens(messages[i]);
    }
    return { tokens: usageTokens + trailingTokens, usageTokens, trailingTokens, lastUsageIndex: usageInfo.index };
  }
  let tokens = 0;
  for (const message of messages)
    tokens += estimateMessageTokens(message);
  return { tokens, usageTokens: 0, trailingTokens: tokens, lastUsageIndex: null };
}
function estimateToolsTokens(tools) {
  if (!tools || tools.length === 0)
    return 0;
  return estimateTextTokens(safeJsonStringify(tools));
}

// src/adapter.ts
import {
  LlmError as LlmError3,
  attributionHeaders as attributionHeaders3,
  contentHasImage as contentHasImage2,
  resolveRetryPolicy as resolveRetryPolicy2,
  LlmAdapter,
  ReasoningEffortId
} from "@deepseek-ai/dsh-llm";
import { deadline, idleWatchdog, timeoutOf } from "@deepseek-ai/dsh-timeout";

// src/config.ts
import z from "@deepseek-ai/schemastery";
import { RetryPolicySchema, resolveRetryPolicy } from "@deepseek-ai/dsh-llm";
import { MAX_TIMER_DELAY_MS } from "@deepseek-ai/dsh-timeout";
var DEFAULT_API_KEY_ENV = DEFAULT_ACCOUNT_REF;
var DEFAULT_REFRESH_MINUTES = 60;
var DEFAULT_STREAM_IDLE_TIMEOUT_MS = 3e5;
var DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS = 6e4;
var DEFAULT_REQUEST_TIMEOUT_MS = 30 * 6e4;
var fields = {
  enabled: z.boolean().default(true),
  // The console page is opt-in: a plugin install must not grow the sidebar.
  sidebarEntry: z.boolean().default(false),
  usageDisplay: z.union(USAGE_DISPLAY_MODES.map((mode) => z.const(mode))).default(DEFAULT_USAGE_DISPLAY),
  showSidebarQuota: z.boolean().default(false),
  showModelBadge: z.boolean().default(DEFAULT_SHOW_MODEL_BADGE),
  usagePillStyle: z.union(USAGE_PILL_STYLES.map((style) => z.const(style))).default(DEFAULT_USAGE_PILL_STYLE),
  usagePillBorder: z.boolean().default(DEFAULT_USAGE_PILL_BORDER),
  // A tier code, not a closed list: a plan the gateway adds later has to survive
  // a settings round trip instead of failing the whole profile's validation.
  kodoPlan: z.string().pattern(KODO_PLAN_CODE_PATTERN).default(DEFAULT_KODO_PLAN),
  modelVisibility: z.dict(z.boolean().required()).default({}),
  // A bare environment variable name: an empty string would otherwise pass the
  // schema, then never match any account (accountRefOf normalizes it away) and
  // silently deregister the route while the default credential still resolves.
  apiKeyEnv: z.string().role("credential-ref").pattern(ACCOUNT_REF_PATTERN).default(DEFAULT_API_KEY_ENV),
  accounts: z.union([z.const(null), z.array(z.object({
    id: z.string().required(),
    name: z.string().required(),
    apiKeyEnv: z.string().role("credential-ref").pattern(ACCOUNT_REF_PATTERN).required(),
    plan: z.string().pattern(KODO_PLAN_CODE_PATTERN)
  })).max(MAX_ACCOUNTS)]).default(null),
  autoSwitch: z.boolean().default(false),
  // Settings rebuild and serialize this schema before sending it to clients.
  // Keep it data-only: a rehydrated transform loses its callback on forwarding.
  baseURL: z.string().default(DEFAULT_BASE_URL),
  proxyURL: z.string().default(""),
  refreshMinutes: z.number().step(1).min(1).max(7 * 24 * 60).default(DEFAULT_REFRESH_MINUTES),
  streamIdleTimeoutMs: z.number().min(Number.MIN_VALUE).max(MAX_TIMER_DELAY_MS).default(DEFAULT_STREAM_IDLE_TIMEOUT_MS),
  requestPreparationTimeoutMs: z.number().step(1).min(1).max(MAX_TIMER_DELAY_MS).default(DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS),
  requestTimeoutMs: z.number().step(1).min(1).max(MAX_TIMER_DELAY_MS).default(DEFAULT_REQUEST_TIMEOUT_MS),
  retryPolicy: RetryPolicySchema.default(defaultKodoRetryPolicy()),
  maxImages: z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER),
  // The image defaults are the generic pi-ai adapter's: one normalized
  // request image fits the budget, and fifteen of them fit the payload cap.
  maxRequestImageBytes: z.number().step(1).min(1).default(DEFAULT_MAX_REQUEST_IMAGE_BYTES),
  requestImagePixelBudget: z.number().step(1).min(1).default(DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET),
  requestImageMaxBytes: z.number().step(1).min(1).default(DEFAULT_REQUEST_IMAGE_MAX_BYTES),
  // null explicitly selects catalog values, overriding even inherited profile limits.
  modelLimits: z.dict(z.union([z.const(null), z.object({
    contextWindow: z.union([z.const(null), z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER)]),
    maxTokens: z.union([z.const(null), z.number().step(1).min(1).max(Number.MAX_SAFE_INTEGER)]),
    defaultReasoningEffort: z.union([z.const(null), z.string().pattern(REASONING_CHOICE_PATTERN)]),
    thinkingBudgets: z.union([z.const(null), z.array(z.number().step(1).min(1).max(MAX_THINKING_BUDGET_TOKENS).required()).max(16)])
  })])).default({}),
  modelProtocols: z.dict(z.union(KODO_PROTOCOLS.map((protocol) => z.const(protocol))).required()).default({}),
  // Trailers need undici's dispatcher API, so this switch also selects the transport.
  requestCredits: z.boolean().default(false)
};
var PlainConfig = z.object(fields);
var DEFAULT_CONFIG = PlainConfig();
var Config = z.object(Object.fromEntries(
  Object.entries(fields).map(([key, schema]) => [key, schema.volatile()])
));
function readConfig(config) {
  const read = (key) => {
    const ref = config[key];
    if (ref !== null && typeof ref === "object" && typeof ref.get === "function") {
      return ref.get();
    }
    return ref === void 0 ? DEFAULT_CONFIG[key] : ref;
  };
  return Object.fromEntries(Object.keys(fields).map((key) => [key, read(key)]));
}
function diagnosticBaseURL(raw) {
  try {
    const url = new URL(raw);
    url.username = "";
    url.password = "";
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return raw.includes("@") ? "[redacted URL]" : raw;
  }
}
function assertBaseURL(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`llm-openkodo: baseURL "${diagnosticBaseURL(raw)}" is not a valid URL`);
  }
  if (url.username || url.password) {
    throw new Error("llm-openkodo: baseURL must not embed credentials; remove the user:password@ part");
  }
  const display = diagnosticBaseURL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`llm-openkodo: baseURL "${display}" must be http or https`);
  }
  if (url.search.length > 0 || url.hash.length > 0) {
    throw new Error(`llm-openkodo: baseURL "${display}" must not carry a query or fragment`);
  }
  return url.toString().replace(/\/+$/, "");
}
function assertApiKeyEnv(raw) {
  if (!ACCOUNT_REF_PATTERN.test(raw)) {
    throw new Error(`llm-openkodo: apiKeyEnv "${raw}" must be an environment variable name ([A-Za-z_][A-Za-z0-9_]*)`);
  }
}
function validateKodoConfig(value) {
  assertBaseURL(value.baseURL);
  assertProxyURL(value.proxyURL);
  assertApiKeyEnv(value.apiKeyEnv);
  assertAccounts(value.accounts, value.apiKeyEnv);
  if (value.retryPolicy !== void 0) {
    resolveRetryPolicy(value.retryPolicy, "llm-openkodo.retryPolicy");
  }
}
function installHostSettings(ctx) {
  ctx.inject(["settings"], (settingsCtx) => {
    settingsCtx.effect(() => settingsCtx.settings.configure({ auto: false }, ctx.fiber));
  });
  ctx.on("internal/config", (fiber, next) => {
    const value = next();
    if (fiber !== ctx.fiber) return value;
    const raw = value;
    if (typeof raw.apiKeyEnv === "string") assertApiKeyEnv(raw.apiKeyEnv);
    validateKodoConfig(PlainConfig(value));
    return value;
  });
}

// src/conversion.ts
import {
  LlmError,
  requiredImageOffload,
  projectOffloadedImages,
  IMAGE_OFFLOAD_REQUIRED_CODE,
  contentHasImage,
  offloadedImageText,
  requestImageHandleText,
  CONTEXT_WINDOW_EXCEEDED_CODE,
  EMPTY_RESPONSE_CODE,
  isQuotaExceededError,
  QUOTA_EXCEEDED_CODE
} from "@deepseek-ai/dsh-llm";
import {
  requestImageDimensions
} from "@deepseek-ai/dsh-attachment";
import { brandString } from "@deepseek-ai/dsh-brand";

// src/transport.ts
import { ProxyAgent, Socks5ProxyAgent, buildConnector } from "undici";
import { setTimeout as delay } from "node:timers/promises";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { isContextWindowExceededError } from "@deepseek-ai/dsh-llm";
var OPENKODO_INPUT_LENGTH_ERROR = /The model could not process this request\. Check the input length and parameters, then retry\./i;
function isKodoContextCapacityError(detail) {
  return isContextWindowExceededError(detail) || OPENKODO_INPUT_LENGTH_ERROR.test(detail);
}
var CONTEXT_CAPACITY_HINT = "For context capacity failures, compact the conversation (/compact) or lower this model's Max output in OpenKodo settings, then retry.";
function waitWithSignal(work, signal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve2, reject) => {
    const cleanup = () => {
      signal?.removeEventListener("abort", abort);
    };
    const abort = () => {
      cleanup();
      reject(signal.reason);
    };
    signal?.addEventListener("abort", abort, { once: true });
    Promise.resolve().then(() => {
      signal?.throwIfAborted();
      return work();
    }).then((value) => {
      cleanup();
      resolve2(value);
    }, (error) => {
      cleanup();
      reject(error);
    });
  });
}
function bareHostConnector(connector) {
  const bare = (host) => host.replace(/^\[|\]$/g, "");
  return (options, callback) => connector({ ...options, hostname: bare(options.hostname), host: options.host && bare(options.host) }, callback);
}
var socksProxyConnector = bareHostConnector(buildConnector({ timeout: 1e4 }));
var ProxyTransport = class {
  current;
  retired = /* @__PURE__ */ new Set();
  disposed = false;
  forProxy(raw) {
    const address = assertProxyURL(raw);
    if (!address) {
      this.retire();
      return void 0;
    }
    return (input, init) => {
      if (this.disposed) return Promise.reject(new Error("OpenKodo proxy transport is disposed"));
      const dispatcher = this.dispatcherFor(address);
      const options = { ...init, ...dispatcher === void 0 ? {} : { dispatcher } };
      return globalThis.fetch(input, options);
    };
  }
  /**
   * The dispatcher a proxy address resolves to, created on first use.
   *
   * The credits path drives undici's dispatcher API directly, so it needs the
   * same pooled agent the fetch path uses; sharing it keeps one connection pool
   * and one retirement path per address.
   * @param raw - the configured proxy URL; blank selects the direct transport.
   * @returns the dispatcher, or undefined for the direct transport.
   */
  dispatcherFor(raw) {
    if (this.disposed) return void 0;
    const address = assertProxyURL(raw);
    if (!address) return void 0;
    if (this.current?.address !== address) {
      const url = new URL(address);
      const dispatcher = url.protocol === "socks5:" ? new Socks5ProxyAgent(url, { connect: socksProxyConnector }) : new ProxyAgent(address);
      this.retire();
      this.current = { address, dispatcher };
    }
    return this.current.dispatcher;
  }
  /** Close replaced pools after their in-flight response bodies have finished. */
  retire() {
    if (!this.current) return;
    const { dispatcher } = this.current;
    this.current = void 0;
    this.retired.add(dispatcher);
    void dispatcher.close().catch(() => dispatcher.destroy()).catch(() => {
    }).finally(() => {
      this.retired.delete(dispatcher);
    });
  }
  /** Unloading the mount cancels remaining requests and releases every pool. */
  async dispose() {
    this.disposed = true;
    const dispatchers = [...this.retired, ...this.current ? [this.current.dispatcher] : []];
    this.current = void 0;
    this.retired.clear();
    await Promise.all(dispatchers.map((dispatcher) => dispatcher.destroy().catch(() => {
    })));
  }
};
var RETRYABLE_CODES = /* @__PURE__ */ new Set(["ECONNRESET", "EPIPE", "UND_ERR_SOCKET", "EAI_AGAIN"]);
function errorCauses(error) {
  const causes = [];
  for (let depth = 0; depth < 5 && error !== null && typeof error === "object"; depth += 1) {
    causes.push(error);
    error = "cause" in error ? error.cause : void 0;
  }
  return causes;
}
function retryableTransportFailure(error) {
  if (error instanceof SyntaxError || error instanceof RangeError) return false;
  for (const cause of errorCauses(error)) {
    if (cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError")) return false;
    if ("code" in cause && typeof cause.code === "string") return RETRYABLE_CODES.has(cause.code);
  }
  return false;
}
function transportFailure(error) {
  const causes = errorCauses(error);
  if (causes.some((cause) => cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError"))) {
    return "request timed out or was aborted";
  }
  for (const cause of causes) {
    if ("code" in cause && typeof cause.code === "string" && /^[A-Z][A-Z0-9_]+$/.test(cause.code)) {
      return `network error (${cause.code})`;
    }
  }
  return "network request failed";
}
function diagnosticURL(raw) {
  const url = new URL(raw);
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.href;
}
async function fetchJsonResponse(url, init, maxBytes, encoding = "identity", fetcher = globalThis.fetch, readError) {
  if ((init.method ?? "GET").toUpperCase() !== "GET") throw new TypeError("JSON requests must use GET");
  const headers = new Headers(init.headers);
  headers.set("accept-encoding", encoding);
  const options = { ...init, method: "GET", headers };
  const signal = init.signal ?? void 0;
  for (let attempt = 0; ; attempt += 1) {
    signal?.throwIfAborted();
    try {
      const response = await waitWithSignal(async () => {
        const response2 = await fetcher(url, options);
        if (signal?.aborted) {
          cancelResponse(response2, signal.reason);
          signal.throwIfAborted();
        }
        return response2;
      }, signal);
      if (!response.ok) {
        if (readError) {
          let body2;
          try {
            body2 = await waitWithSignal(() => readError(response), signal);
          } catch {
            signal?.throwIfAborted();
          } finally {
            cancelResponse(response);
          }
          signal?.throwIfAborted();
          return { response, body: body2 };
        }
        cancelResponse(response);
        signal?.throwIfAborted();
        return { response, body: void 0 };
      }
      const body = await readJsonResponse(response, maxBytes, { gzip: encoding === "gzip", signal });
      signal?.throwIfAborted();
      return { response, body };
    } catch (error) {
      signal?.throwIfAborted();
      if (attempt > 0 || !retryableTransportFailure(error)) throw error;
      await delay(150, void 0, { signal });
    }
  }
}
function cancelResponse(response, reason) {
  void response.body?.cancel(reason).catch(() => {
  });
}
async function readBoundedBody(response, maxBytes, signal) {
  if (signal?.aborted) {
    cancelResponse(response, signal.reason);
    signal.throwIfAborted();
  }
  if (response.body === null) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await waitWithSignal(() => reader.read(), signal);
      signal?.throwIfAborted();
      if (done) return Buffer.concat(chunks, size);
      if (value.byteLength > maxBytes - size) {
        throw new RangeError(`Response body exceeds ${maxBytes} byte limit`);
      }
      size += value.byteLength;
      chunks.push(value);
    }
  } catch (error) {
    void reader.cancel(error).catch(() => {
    });
    throw error;
  } finally {
    reader.releaseLock();
  }
}
async function readGzipBody(bytes, maxBytes, signal) {
  const chunks = [];
  let size = 0;
  await pipeline(Readable.from([bytes]), createGunzip(), new Writable({
    write(chunk, _encoding, done) {
      if (chunk.length > maxBytes - size) {
        done(new RangeError(`Response body exceeds ${maxBytes} byte limit`));
        return;
      }
      size += chunk.length;
      chunks.push(chunk);
      done();
    }
  }), { signal: signal ?? void 0 });
  return Buffer.concat(chunks, size);
}
async function readJsonResponse(response, maxBytes, options = {}) {
  const signal = options.signal ?? void 0;
  let bytes = await readBoundedBody(response, maxBytes, signal);
  if (options.gzip && bytes[0] === 31 && bytes[1] === 139) {
    try {
      bytes = await readGzipBody(bytes, maxBytes, signal);
    } catch (error) {
      options.signal?.throwIfAborted();
      if (error instanceof RangeError) throw error;
      throw new SyntaxError("Response is not valid gzip", { cause: error });
    }
  }
  const body = await (() => {
    signal?.throwIfAborted();
    try {
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (error) {
      throw new SyntaxError("Response is not valid JSON", { cause: error });
    }
  })();
  signal?.throwIfAborted();
  return body;
}
function readErrorEnvelope(body) {
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { modelOnly: false };
    const row = parsed;
    const inner = row.error;
    return {
      error: inner && typeof inner === "object" && !Array.isArray(inner) ? inner : row,
      modelOnly: typeof row.model === "string" && Object.keys(row).length === 1
    };
  } catch {
  }
  return { modelOnly: false };
}
function retryAfterSecondsFromBody(body) {
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
    const raw = parsed.retry_after;
    const seconds = typeof raw === "number" ? raw : typeof raw === "string" && /^\d+$/.test(raw.trim()) ? Number(raw) : void 0;
    return seconds !== void 0 && Number.isFinite(seconds) && seconds > 0 && seconds <= 3600 ? seconds : void 0;
  } catch {
  }
  return void 0;
}
function upstreamGatewaySummary(body) {
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
    const row = parsed;
    const zone = typeof row.zone === "string" ? row.zone : void 0;
    const name2 = typeof row.error_name === "string" ? row.error_name : void 0;
    if (zone === void 0 && name2 === void 0) return void 0;
    const ray = typeof row.ray_id === "string" ? row.ray_id : void 0;
    const seconds = retryAfterSecondsFromBody(body);
    const parts = [`Cloudflare ${name2 ?? "gateway error"}${zone === void 0 ? "" : ` at ${zone}`}`];
    if (seconds !== void 0) parts.push(`retry after ${seconds}s`);
    if (ray !== void 0) parts.push(`ray ${ray}`);
    return parts.join(" \xB7 ");
  } catch {
  }
  return void 0;
}
var RETRYABLE_FAILURES = /* @__PURE__ */ new Set(["SERVER", "TIMEOUT", "RATE_LIMIT", "TRANSPORT", "EMPTY_RESPONSE", "MALFORMED_RESPONSE", "STREAM_CLOSED"]);
var ACCOUNT_SCOPED_FAILURES = /* @__PURE__ */ new Set(["AUTH", "MISSING_CREDENTIAL", "INVALID_CREDENTIAL", "QUOTA", "RATE_LIMIT"]);
var MODEL_SCOPED_FAILURES = /* @__PURE__ */ new Set(["MODEL_UNSUPPORTED", "PERMISSION_DENIED", "UNKNOWN_MODEL", "CONTEXT_WINDOW_EXCEEDED", "UNSUPPORTED_CONTENT"]);
function isProviderNotConfigured(error) {
  if (error === void 0) return false;
  if (error.code === "provider_not_configured") return true;
  return typeof error.message === "string" && /provider (?:is )?not configured/i.test(error.message);
}
function classifyKodoError(status, body, fallback, budget = {}) {
  const { error, modelOnly } = readErrorEnvelope(body);
  if (status === 401) return "AUTH";
  if (status === 402) return "QUOTA";
  if (status === 403) return "PERMISSION_DENIED";
  if (status === 404) return "UNKNOWN_MODEL";
  if (status === 429) return "RATE_LIMIT";
  if (status === 408) return "TIMEOUT";
  if (status >= 500 && isProviderNotConfigured(error)) return "MODEL_UNSUPPORTED";
  if (status >= 500) return "SERVER";
  if (status === 400 || status === 413 || status === 422) {
    const message = typeof error?.message === "string" ? error.message : body;
    if (isKodoContextCapacityError([error?.type, error?.code, message].join(" "))) return "CONTEXT_WINDOW_EXCEEDED";
    const { contextWindow, estimatedContextTokens, maxTokens = 0 } = budget;
    if (status === 400 && modelOnly && contextWindow !== void 0 && Number.isFinite(contextWindow) && contextWindow > 0 && estimatedContextTokens !== void 0 && Number.isFinite(estimatedContextTokens) && estimatedContextTokens >= 0 && Number.isFinite(maxTokens) && maxTokens >= 0 && estimatedContextTokens + maxTokens >= contextWindow * 0.8) return "CONTEXT_WINDOW_EXCEEDED";
    return fallback === "CONTEXT_WINDOW_EXCEEDED" ? fallback : "INVALID_REQUEST";
  }
  return fallback;
}
function retryAfterDeadline(value, now = Date.now(), serverDate) {
  if (value === null) return void 0;
  const raw = value.trim();
  let delayMs;
  if (/^\d+$/.test(raw)) delayMs = Number(raw) * 1e3;
  else {
    if (!/^(?:[A-Za-z]{3},|[A-Za-z]+,|[A-Za-z]{3} [A-Za-z]{3} )/.test(raw)) return void 0;
    const date = Date.parse(raw);
    const server = serverDate ? Date.parse(serverDate) : NaN;
    delayMs = Math.max(0, date - (Number.isFinite(server) ? server : now));
  }
  const until = now + delayMs;
  return Number.isSafeInteger(until) && until >= now && until <= 864e13 ? until : void 0;
}
var MAX_BODY_BYTES = 16 * 1024;
var BODY_READ_TIMEOUT_MS = 1e3;
async function previewBody(response, callerSignal) {
  const chunks = [];
  let bytes = 0;
  let truncated = false;
  let readFailed = false;
  let reader;
  const signal = callerSignal ? AbortSignal.any([callerSignal, AbortSignal.timeout(BODY_READ_TIMEOUT_MS)]) : AbortSignal.timeout(BODY_READ_TIMEOUT_MS);
  const abort = Promise.withResolvers();
  const onAbort = () => {
    abort.reject(signal.reason);
  };
  try {
    signal.throwIfAborted();
    reader = response.clone().body?.getReader();
    if (reader) {
      signal.addEventListener("abort", onAbort, { once: true });
      while (true) {
        const part = await Promise.race([reader.read(), abort.promise]);
        if (part.done) break;
        const remaining = MAX_BODY_BYTES - bytes;
        chunks.push(part.value.slice(0, remaining));
        bytes += Math.min(part.value.byteLength, remaining);
        if (part.value.byteLength > remaining) {
          truncated = true;
          break;
        }
      }
    }
  } catch {
    readFailed = true;
  } finally {
    signal.removeEventListener("abort", onAbort);
    if (reader) void reader.cancel().catch(() => {
    });
  }
  return {
    text: Buffer.concat(chunks, bytes).toString("utf8"),
    bytes,
    truncated,
    ...readFailed ? { readFailed: true } : {}
  };
}
var GatewayDiagnostics = class {
  constructor(options) {
    this.options = options;
    this.secrets = [options.apiKey];
    if (options.proxyURL) {
      const url = new URL(options.proxyURL);
      for (const value of [url.username, url.password]) {
        if (value) this.secrets.push(value, decodeURIComponent(value));
      }
      if (url.username || url.password) {
        this.secrets.push(Buffer.from(`${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`).toString("base64"));
      }
    }
    this.secrets = [...new Set(this.secrets.flatMap((secret) => [secret, JSON.stringify(secret).slice(1, -1)]))].sort((a, b) => b.length - a.length);
  }
  retryAt;
  transportFailed = false;
  evidence;
  code;
  secrets;
  redact(text, truncated = false) {
    for (const secret of this.secrets) {
      if (!secret) continue;
      text = text.replaceAll(secret, "[REDACTED]");
      if (truncated) for (let length = Math.min(secret.length - 1, text.length); length > 0; length--) {
        if (text.endsWith(secret.slice(0, length))) {
          text = text.slice(0, -length) + "[REDACTED]";
          break;
        }
      }
    }
    return text;
  }
  fetch = async (input, init) => {
    let response;
    try {
      response = await (this.options.fetch ?? globalThis.fetch)(input, init);
    } catch (error) {
      this.transportFailed = true;
      throw error;
    }
    if (!response.ok) {
      this.retryAt = retryAfterDeadline(response.headers.get("retry-after"), Date.now(), response.headers.get("date"));
      const signal = init?.signal ?? (input instanceof Request ? input.signal : void 0);
      const preview = previewBody(response, signal);
      this.code = preview.then((body) => {
        if (this.retryAt === void 0) {
          const seconds = retryAfterSecondsFromBody(body.text);
          if (seconds !== void 0) this.retryAt = Date.now() + seconds * 1e3;
        }
        return classifyKodoError(response.status, body.text, "PI_AI_ERROR", this.options);
      });
      this.evidence = preview.then((body) => ({
        status: response.status,
        // The gateway's opaque request id: the one key a reader can quote when
        // asking support, so a failed response keeps it beside its body.
        requestId: response.headers.get("x-openkodo-request-id") ?? response.headers.get("x-request-id"),
        body: { ...body, text: this.redact(body.text, body.truncated || body.readFailed) }
      }));
    }
    return response;
  };
  async failureCode(fallback) {
    const code = await this.code;
    return code === void 0 || code === "PI_AI_ERROR" || code === "INVALID_REQUEST" && fallback === "CONTEXT_WINDOW_EXCEEDED" ? fallback : code;
  }
  /**
   * The gateway's own explanation of why it cannot serve this model right now,
   * when the refusal names a provider it has not configured.
   *
   * OpenKodo lists a model in `/v1/models` before the upstream provider behind
   * it is wired up, then answers every request for it with HTTP 503
   * `provider_not_configured`. That is a standing configuration fact, not a
   * transient outage: retrying the same model or failing over to another account
   * cannot help, so the caller records it and the console explains it.
   * @returns the refusal to record, or undefined for every other failure.
   */
  async refusal() {
    const evidence = await this.evidence;
    if (!evidence || evidence.status < 500) return void 0;
    const envelope = readErrorEnvelope(evidence.body.text).error;
    const code = typeof envelope?.code === "string" ? envelope.code : void 0;
    const message = typeof envelope?.message === "string" ? envelope.message : "";
    if (code !== "provider_not_configured" && !/provider is not configured/i.test(message)) return void 0;
    return { status: evidence.status, reason: this.redact(message || code || "provider not configured").slice(0, 256) };
  }
  /**
   * The failure as structured facts.
   *
   * The message keeps the human sentence; this carries the parts a reader acts
   * on — what the gateway returned, whether a retry can help and when, and
   * whether the account or only the model is implicated. Every branch mirrors
   * one recovery path the adapter already takes, so the facts never promise a
   * remedy the code does not attempt.
   * @param code - the provider-neutral failure code for this attempt.
   * @returns the facts, with absent members when the gateway gave no answer.
   */
  async failureFacts(code) {
    const evidence = await this.evidence;
    const retryAt = this.retryAt;
    const facts = {
      // A transport failure never reaches the gateway, so nothing is known.
      retryable: RETRYABLE_FAILURES.has(code),
      accountScoped: ACCOUNT_SCOPED_FAILURES.has(code),
      modelScoped: MODEL_SCOPED_FAILURES.has(code),
      providerUnavailable: code === "MODEL_UNSUPPORTED"
    };
    if (evidence !== void 0) {
      facts.status = evidence.status;
      const envelope = readErrorEnvelope(evidence.body.text).error;
      if (typeof envelope?.code === "string" && envelope.code.length <= 128) {
        facts.upstreamCode = this.redact(envelope.code).slice(0, 512);
      }
      if (typeof envelope?.message === "string" && envelope.message.length > 0) {
        facts.upstreamMessage = this.redact(envelope.message).slice(0, 512);
      }
      const requestId = evidence.requestId?.trim();
      if (requestId !== void 0 && requestId.length > 0 && requestId.length <= 128) facts.requestId = requestId;
    }
    if (retryAt !== void 0 && facts.retryable) facts.retryAtMs = retryAt;
    return facts;
  }
  /** Upstream retry deadline consumed by the host retry policy and key cooldown. */
  retryDeadline() {
    return this.retryAt;
  }
  /** Whether the request never produced an HTTP response at all. */
  get transportFailure() {
    return this.transportFailed;
  }
  async failureMessage(original) {
    let message = this.redact(original);
    const evidence = await this.evidence;
    if (!evidence) {
      if (isKodoContextCapacityError(message)) message += ` [${CONTEXT_CAPACITY_HINT}]`;
      return `${this.options.provider}/${this.options.model}: ${message}`;
    }
    const { status, body } = evidence;
    if (body.bytes > 0 && message.includes("status code (no body)")) message = `${status} ${body.text.slice(0, 1024)}`;
    const presence = body.bytes > 0 ? "nonempty" : body.readFailed ? "unavailable" : "empty";
    const summary = status >= 500 ? upstreamGatewaySummary(body.text) : void 0;
    if (summary !== void 0) {
      const head = message.indexOf("): ");
      message = `${head >= 0 ? message.slice(0, head + 3) : ""}${summary}`;
    }
    message += ` [HTTP ${status}; response body: ${presence}${body.truncated ? ", truncated" : ""}${body.readFailed ? ", incomplete read" : ""}]`;
    if ([400, 413, 422].includes(status)) {
      const { maxTokens, contextWindow } = this.options;
      const allowance = typeof maxTokens === "number" ? `max_tokens=${maxTokens}` : "output allowance unavailable";
      const window = typeof contextWindow === "number" ? `; context window=${contextWindow}` : "";
      message += ` [${allowance}${window}. ${CONTEXT_CAPACITY_HINT}]`;
    }
    return `${this.options.provider}/${this.options.model}: ${message}`;
  }
};
var MAX_ERROR_BYTES = 16 * 1024;
var ERROR_READ_TIMEOUT_MS = 1e3;
var MAX_REASON_CHARS = 256;
function errorMessage(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const error = value;
  for (const field of ["message", "detail", "reason", "error_description"]) {
    if (typeof error[field] === "string" && error[field].trim()) return error[field];
  }
  return errorMessage(error.data) ?? (typeof error.type === "string" ? error.type : typeof error.code === "string" ? error.code : void 0);
}
function redact(text, options, incomplete) {
  const secrets = [options.apiKey];
  for (const endpoint of [options.baseURL, options.proxyURL]) {
    if (!endpoint) continue;
    const url = new URL(endpoint);
    for (const credential of [url.username, url.password]) {
      if (credential) secrets.push(credential, decodeURIComponent(credential));
    }
    if (url.username || url.password) {
      secrets.push(Buffer.from(`${decodeURIComponent(url.username)}:${decodeURIComponent(url.password)}`).toString("base64"));
    }
  }
  const variants = [...new Set(secrets.filter(Boolean).flatMap((secret) => [secret, JSON.stringify(secret).slice(1, -1), encodeURIComponent(secret)]))].sort((left, right) => right.length - left.length);
  for (const secret of variants) {
    text = text.replaceAll(secret, "[REDACTED]");
    if (incomplete) for (let length = Math.min(secret.length - 1, text.length); length > 0; length--) {
      if (text.endsWith(secret.slice(0, length))) {
        text = text.slice(0, -length) + "[REDACTED]";
        break;
      }
    }
  }
  return text.replace(/\b(Bearer|Basic)\s+[\w.~+/=-]+/gi, "$1 [REDACTED]").replace(
    /\b(authorization|proxy-authorization|cookie|set-cookie)\b(["']?\s*:\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\r\n]+)/gi,
    "$1$2[REDACTED]"
  ).replace(
    /\b(api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret|token|password|secret|authorization|cookie)\b(["']?\s*[:=]\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;<>]+)/gi,
    "$1$2[REDACTED]"
  ).replace(/https?:\/\/[^\s<>"']+/gi, (raw) => {
    try {
      const url = new URL(raw);
      url.username = "";
      url.password = "";
      url.search = "";
      url.hash = "";
      return url.href;
    } catch {
      return "[REDACTED URL]";
    }
  });
}
async function readUsageError(response, options) {
  const reader = response.body?.getReader();
  if (!reader) return void 0;
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(ERROR_READ_TIMEOUT_MS)]);
  const abort = Promise.withResolvers();
  const onAbort = () => {
    abort.reject(signal.reason);
  };
  const chunks = [];
  let bytes = 0;
  let incomplete = false;
  try {
    signal.throwIfAborted();
    signal.addEventListener("abort", onAbort, { once: true });
    while (true) {
      const part = await Promise.race([reader.read(), abort.promise]);
      if (part.done) break;
      const remaining = MAX_ERROR_BYTES - bytes;
      chunks.push(part.value.slice(0, remaining));
      bytes += Math.min(part.value.byteLength, remaining);
      if (bytes === MAX_ERROR_BYTES) {
        incomplete = true;
        break;
      }
    }
  } catch {
    incomplete = true;
  } finally {
    signal.removeEventListener("abort", onAbort);
    void reader.cancel().catch(() => {
    });
    reader.releaseLock();
  }
  let text = Buffer.concat(chunks, bytes).toString("utf8").replace(/\uFFFD$/, "");
  try {
    const body = JSON.parse(text);
    text = errorMessage(body && typeof body === "object" && "error" in body ? body.error : void 0) ?? errorMessage(body) ?? "";
  } catch {
    if (/^\s*[\[{]/.test(text)) return void 0;
  }
  text = redact(text, options, incomplete).replace(/<!--[\s\S]*?(?:-->|$)|<(script|style)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi, " ").replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.slice(0, MAX_REASON_CHARS) + (text.length > MAX_REASON_CHARS || incomplete ? "\u2026" : "") : void 0;
}

// src/conversion.ts
import { createHash } from "node:crypto";
function parseArguments(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
  }
  return {};
}
function emptyPiUsage() {
  return {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    totalTokens: 0,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
  };
}
function contextFingerprint(value) {
  const serialized = JSON.stringify(value, (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]])) : item);
  return createHash("sha256").update(serialized).digest("hex");
}
function usageContextSeed(context, provider, model) {
  return contextFingerprint([provider, model, context.systemPrompt ?? "", context.tools ?? []]);
}
function appendUsageContext(prefix, message) {
  if (message.role === "assistant") return contextFingerprint([prefix, {
    role: message.role,
    api: message.api,
    provider: message.provider,
    model: message.model,
    content: message.content,
    responseId: message.responseId,
    providerThinkingLevel: message.providerThinkingLevel
  }]);
  const { timestamp: _timestamp, ...content } = message;
  return contextFingerprint([prefix, content]);
}
var usageKeys = /* @__PURE__ */ new WeakMap();
function piContextUsageKey(context, provider, model) {
  const cached = usageKeys.get(context);
  if (cached && cached.provider === provider && cached.model === model) return cached.key;
  const key = context.messages.reduce(appendUsageContext, usageContextSeed(context, provider, model));
  usageKeys.set(context, { provider, model, key });
  return key;
}
function toPiReplayState(message, requestedModel = message.model, requestedProvider = message.provider, usageContext) {
  const responseModel = message.api === "anthropic-messages" && message.model !== requestedModel ? message.model : message.responseModel;
  const { input, output, cacheRead, cacheWrite, totalTokens } = message.usage;
  const response = {
    kind: "pi-ai",
    version: 2,
    api: message.api,
    provider: requestedProvider,
    ...requestedProvider === message.provider ? {} : { sdkProvider: message.provider },
    model: requestedModel,
    ...responseModel === void 0 ? {} : { responseModel },
    ...message.responseId === void 0 ? {} : { responseId: message.responseId },
    ...message.providerThinkingLevel === void 0 ? {} : { providerThinkingLevel: message.providerThinkingLevel },
    stopReason: message.stopReason
  };
  if (hasUsage(message.usage)) {
    response.usage = { input, output, cacheRead, cacheWrite, totalTokens };
    if (usageContext !== void 0) response.usageContext = appendUsageContext(usageContext, { ...message, model: requestedModel });
  }
  return {
    response,
    blocks: message.content.map((block) => {
      switch (block.type) {
        case "text":
          return {
            type: "text",
            ...block.textSignature === void 0 ? {} : { textSignature: block.textSignature }
          };
        case "thinking":
          return {
            type: "reasoning",
            ...block.thinkingSignature === void 0 ? {} : { thinkingSignature: block.thinkingSignature },
            ...block.redacted === void 0 ? {} : { redacted: block.redacted }
          };
        case "toolCall":
          return {
            type: "tool-call",
            ...block.thoughtSignature === void 0 ? {} : { thoughtSignature: block.thoughtSignature }
          };
      }
    })
  };
}
function invalidReplay(message) {
  throw new LlmError(`invalid pi-ai replay state: ${message}`, "INVALID_REPLAY_STATE");
}
function readReplayState(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return invalidReplay("expected a replay envelope");
  const envelope = value;
  const rawResponse = envelope["response"];
  if (typeof rawResponse !== "object" || rawResponse === null || Array.isArray(rawResponse)) return invalidReplay("expected a response object");
  const response = rawResponse;
  if (response["kind"] !== "pi-ai") return invalidReplay("unknown state kind");
  if (response["version"] !== 2) return invalidReplay(`unsupported version ${String(response["version"])}`);
  for (const key of ["api", "provider", "model"]) {
    if (typeof response[key] !== "string" || response[key].length === 0) return invalidReplay(`${key} must be a non-empty string`);
  }
  if (response["sdkProvider"] !== void 0 && (typeof response["sdkProvider"] !== "string" || response["sdkProvider"].length === 0)) {
    return invalidReplay("sdkProvider must be a non-empty string");
  }
  if (!["stop", "length", "toolUse", "error", "aborted"].includes(String(response["stopReason"]))) {
    return invalidReplay("unknown stopReason");
  }
  if (response["responseModel"] !== void 0 && typeof response["responseModel"] !== "string") return invalidReplay("responseModel must be a string");
  if (response["responseId"] !== void 0 && typeof response["responseId"] !== "string") return invalidReplay("responseId must be a string");
  if (response["providerThinkingLevel"] !== void 0 && typeof response["providerThinkingLevel"] !== "string") return invalidReplay("providerThinkingLevel must be a string");
  if (response["usageContext"] !== void 0 && (typeof response["usageContext"] !== "string" || !/^[a-f0-9]{64}$/.test(response["usageContext"]))) {
    return invalidReplay("usageContext must be a SHA-256 fingerprint");
  }
  if (response["usage"] !== void 0) {
    const usage = response["usage"];
    if (typeof usage !== "object" || usage === null || Array.isArray(usage)) return invalidReplay("usage must be an object");
    for (const field of ["input", "output", "cacheRead", "cacheWrite", "totalTokens"]) {
      const tokens = usage[field];
      if (typeof tokens !== "number" || !Number.isFinite(tokens) || tokens < 0) return invalidReplay(`usage ${field} must be a non-negative finite number`);
    }
  }
  const blocks = envelope["blocks"];
  if (!Array.isArray(blocks)) return invalidReplay("blocks must be an array");
  for (const [index, value2] of blocks.entries()) {
    if (typeof value2 !== "object" || value2 === null || Array.isArray(value2)) return invalidReplay(`block ${index} must be an object`);
    const block = value2;
    if (!["text", "reasoning", "tool-call"].includes(String(block["type"]))) return invalidReplay(`block ${index} has an unknown type`);
    for (const signature of ["textSignature", "thinkingSignature", "thoughtSignature"]) {
      if (block[signature] !== void 0 && typeof block[signature] !== "string") return invalidReplay(`block ${index} ${signature} must be a string`);
    }
    if (block["redacted"] !== void 0 && typeof block["redacted"] !== "boolean") return invalidReplay(`block ${index} redacted must be boolean`);
  }
  return {
    response,
    blocks
  };
}
function foreignAssistant(message) {
  const source = message.source.kind === "model" ? message.source : void 0;
  const content = [];
  for (const block of message.content) {
    switch (block.type) {
      case "text":
        content.push({ type: "text", text: block.text });
        break;
      case "reasoning":
        content.push({ type: "thinking", thinking: block.text });
        break;
      case "tool-call":
        content.push({
          type: "toolCall",
          id: block.id,
          name: block.name,
          arguments: parseArguments(block.arguments)
        });
        break;
      case "image":
        throw new LlmError("pi-ai chat history cannot represent structured assistant image output", "UNSUPPORTED_CONTENT");
      default:
        break;
    }
  }
  return {
    role: "assistant",
    content,
    // Deliberately never equals a catalog API: absent replay state is foreign
    // even if source names the same provider/model as this request.
    api: "dsh-foreign",
    provider: source?.provider ?? "dsh-foreign",
    model: source?.model ?? "dsh-foreign",
    usage: emptyPiUsage(),
    stopReason: content.some((piece) => piece.type === "toolCall") ? "toolUse" : "stop",
    timestamp: 0
  };
}
function replayedAssistant(message, source, rawState) {
  const state = readReplayState(rawState);
  if (state.response.provider !== source.provider) return invalidReplay("provider does not match assistant source");
  if (state.response.model !== source.model) return invalidReplay("model does not match assistant source");
  if (state.blocks.length !== message.content.length) return invalidReplay("block count does not match assistant content");
  const content = message.content.map((block, index) => {
    const replay = state.blocks[index];
    if (replay === void 0 || replay.type !== block.type) return invalidReplay(`block ${index} does not match assistant content`);
    switch (block.type) {
      case "text":
        return {
          type: "text",
          text: block.text,
          ...replay.type === "text" && replay.textSignature !== void 0 ? { textSignature: replay.textSignature } : {}
        };
      case "reasoning":
        return {
          type: "thinking",
          thinking: block.text,
          ...replay.type === "reasoning" && replay.thinkingSignature !== void 0 ? { thinkingSignature: replay.thinkingSignature } : {},
          ...replay.type === "reasoning" && replay.redacted !== void 0 ? { redacted: replay.redacted } : {}
        };
      case "tool-call":
        return {
          type: "toolCall",
          id: block.id,
          name: block.name,
          arguments: parseArguments(block.arguments),
          ...replay.type === "tool-call" && replay.thoughtSignature !== void 0 ? { thoughtSignature: replay.thoughtSignature } : {}
        };
      /* v8 ignore next -- readReplayState rejects unknown replay tags, so an equal plugin-added Harness tag cannot reach this switch */
      default:
        return invalidReplay(`block ${index} has an unsupported Harness type`);
    }
  });
  return {
    role: "assistant",
    content,
    api: state.response.api,
    provider: state.response.sdkProvider ?? state.response.provider,
    // SDK signature matching uses the requested identity even when Anthropic reports an alias.
    model: state.response.model,
    ...state.response.responseModel === void 0 ? {} : { responseModel: state.response.responseModel },
    ...state.response.responseId === void 0 ? {} : { responseId: state.response.responseId },
    ...state.response.providerThinkingLevel === void 0 ? {} : { providerThinkingLevel: state.response.providerThinkingLevel },
    usage: { ...emptyPiUsage(), ...state.response.usage },
    stopReason: state.response.stopReason,
    timestamp: 0
  };
}
function toPiAssistant(message, onDegrade) {
  const source = message.source;
  if (source.kind !== "model" || source.replayState === void 0) return foreignAssistant(message);
  try {
    return replayedAssistant(message, source, source.replayState);
  } catch (error) {
    if (!(error instanceof LlmError) || error.code !== "INVALID_REPLAY_STATE") throw error;
    onDegrade?.(error.message);
    return foreignAssistant(message);
  }
}
function projectRequestImages(messages, policy) {
  if (policy.exact && policy.maxBytes !== void 0 || policy.maxImages !== void 0) {
    const offloadImages = requiredImageOffload(
      messages,
      { representation: "base64", maxBytes: policy.exact ? policy.maxBytes : void 0, maxImages: policy.maxImages, countQuantum: 1 },
      (block) => policy.exact ? policy.byteLength(block.attachment) : 0
    );
    if (offloadImages > 0) throw new LlmError(
      `pi-ai request images exceed the configured image count or base64 payload bound; ${offloadImages} more oldest occurrence(s) must be offloaded.`,
      IMAGE_OFFLOAD_REQUIRED_CODE,
      { offloadImages }
    );
  }
  return policy.exact ? projectOffloadedImages(messages, policy.placeholder) : messages;
}
function flattenText(message) {
  return message.content.filter((block) => block.type === "text").map((block) => block.text).join("");
}
function assertSupportedHistory(messages) {
  for (const message of messages) {
    if (message.role === "developer") throw new LlmError("Developer messages are not supported yet", "UNSUPPORTED_CONTENT");
    if (!["system", "user", "assistant", "tool"].includes(message.role)) {
      throw new LlmError(`Unsupported message role: ${message.role}`, "UNSUPPORTED_CONTENT");
    }
    if (message.content.some((block) => block.type === "tool-addition" || block.type === "tool-removal")) {
      throw new LlmError("Tool-change blocks require developer role", "UNSUPPORTED_CONTENT");
    }
    if (message.role !== "user" && message.role !== "tool" && contentHasImage(message.content)) {
      throw new LlmError(
        `pi-ai cannot represent an image in an in-history ${message.role} message`,
        "UNSUPPORTED_CONTENT"
      );
    }
  }
}
async function userContent(blocks, requestImages, resolveImageAccess) {
  const content = [];
  for (const block of blocks) {
    switch (block.type) {
      case "text":
        if (block.text.length > 0) content.push({ type: "text", text: block.text });
        break;
      case "image": {
        const version = requestImages.get(block.attachment.attachmentId);
        content.push({
          type: "text",
          text: requestImageHandleText(block.attachment, version, resolveImageAccess(block.attachment))
        });
        content.push({
          type: "image",
          data: Buffer.from(version.data).toString("base64"),
          mimeType: version.mediaType
        });
        break;
      }
      default:
        break;
    }
  }
  if (content.every((block) => block.type === "text")) return content.map((block) => block.text).join("");
  return content;
}
function collectImageRefs(blocks, refs, occurrences) {
  for (const block of blocks) {
    if (block.type === "image") {
      if (block.offloaded !== true) {
        refs.set(block.attachment.attachmentId, block.attachment);
        occurrences.set(block.attachment.attachmentId, (occurrences.get(block.attachment.attachmentId) ?? 0) + 1);
      }
    }
  }
}
async function prepareRequestImages(messages, attachments, budget, signal, maxEncodedBytes, checkBudget) {
  const refs = /* @__PURE__ */ new Map();
  const occurrences = /* @__PURE__ */ new Map();
  for (const message of messages) collectImageRefs(message.content, refs, occurrences);
  const orderedRefs = [...refs.values()];
  const versions = /* @__PURE__ */ new Map();
  const cancelled = new AbortController();
  const preparationSignal = signal ? AbortSignal.any([signal, cancelled.signal]) : cancelled.signal;
  let next = 0;
  let failed = false;
  let failure;
  let encodedBytes = 0;
  const worker = async () => {
    try {
      while (next < orderedRefs.length) {
        preparationSignal.throwIfAborted();
        const ref = orderedRefs[next++];
        const image = await waitWithSignal(() => attachments.readImageRequest(ref, requestImageTargetFor(ref, budget), preparationSignal), preparationSignal);
        preparationSignal.throwIfAborted();
        versions.set(ref.attachmentId, image);
        encodedBytes += Math.ceil(image.bytes / 3) * 4 * occurrences.get(ref.attachmentId);
        if (maxEncodedBytes !== void 0 && encodedBytes > maxEncodedBytes) checkBudget?.(versions);
      }
    } catch (error) {
      if (!failed) {
        failed = true;
        failure = error;
        cancelled.abort(error);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, orderedRefs.length) }, worker));
  if (failed) throw failure;
  return versions;
}
function toolsOf(options) {
  if (options.tools?.some((tool) => tool.deferLoading === true)) {
    throw new LlmError("Deferred tool loading is not supported yet", "UNSUPPORTED_CONTENT");
  }
  return options.tools?.map((tool) => ({
    name: tool.name,
    description: tool.description,
    // ToolSchema.parameters is a JSON Schema object; pi-ai's TSchema
    // (TypeBox) is structurally JSON Schema, so it assigns directly.
    parameters: tool.parameters
  }));
}
function splitSystemPrompt(options) {
  if (options.system !== void 0) return { systemPrompt: options.system, messages: options.messages };
  const [first2, ...rest] = options.messages;
  if (first2?.role !== "system") return { systemPrompt: void 0, messages: options.messages };
  const text = flattenText(first2);
  return { systemPrompt: text.length > 0 ? text : void 0, messages: rest };
}
function piContext(systemPrompt, options, messages, usageContexts) {
  const tools = toolsOf(options);
  const context = {
    ...systemPrompt !== void 0 ? { systemPrompt } : {},
    messages,
    ...tools !== void 0 && tools.length > 0 ? { tools } : {}
  };
  if (usageContexts.size === 0) {
    for (const message of messages) {
      if (message.role === "assistant") message.usage = emptyPiUsage();
    }
    return context;
  }
  let prefix = usageContextSeed(context, options.provider, options.model);
  for (const message of messages) {
    prefix = appendUsageContext(prefix, message);
    if (message.role === "assistant" && usageContexts.get(message) !== prefix) message.usage = emptyPiUsage();
  }
  usageKeys.set(context, { provider: options.provider, model: options.model, key: prefix });
  return context;
}
function appendAssistant(message, messages, toolNames, usageContexts, onReplayDegrade) {
  const assistant = toPiAssistant(message, onReplayDegrade);
  const replay = message.source.replayState;
  const usageContext = replay?.response?.usageContext;
  if (typeof usageContext === "string") usageContexts.set(assistant, usageContext);
  for (const block of assistant.content) {
    if (block.type === "toolCall") toolNames.set(brandString(block.id), block.name);
  }
  messages.push(assistant);
}
function textOnlyContext(options, onReplayDegrade) {
  assertSupportedHistory(options.messages);
  const split = splitSystemPrompt(options);
  const toolNames = /* @__PURE__ */ new Map();
  const usageContexts = /* @__PURE__ */ new Map();
  const messages = [];
  for (const message of split.messages) {
    if (contentHasImage(message.content)) {
      throw new LlmError("pi-ai image conversion requires the durable attachment service", "UNSUPPORTED_CONTENT");
    }
    if (message.role === "tool") {
      const tool = message;
      messages.push({
        role: "toolResult",
        toolCallId: tool.toolCallId,
        toolName: toolNames.get(tool.toolCallId) ?? "unknown",
        content: [{ type: "text", text: flattenText(tool) || "(no output)" }],
        isError: tool.isError ?? false,
        timestamp: 0
      });
      continue;
    }
    if (message.role === "system") {
      messages.push({ role: "user", content: flattenText(message), timestamp: 0 });
      continue;
    }
    if (message.role === "assistant") {
      appendAssistant(message, messages, toolNames, usageContexts, onReplayDegrade);
      continue;
    }
    messages.push({ role: "user", content: flattenText(message), timestamp: 0 });
  }
  return piContext(split.systemPrompt, options, messages, usageContexts);
}
function requestImageTargetFor(ref, budget) {
  return {
    ...requestImageDimensions(ref.width, ref.height, budget.maxPixels),
    maxPixels: budget.maxPixels,
    maxBytes: budget.maxBytes,
    maxImageBytes: budget.maxBytes,
    imageTargetBytes: budget.maxBytes
  };
}
function toPiContext(options, images, onReplayDegrade) {
  return images === void 0 ? textOnlyContext(options, onReplayDegrade) : toPiContextWithImages(options, images, onReplayDegrade);
}
async function toPiContextWithImages(options, images, onReplayDegrade) {
  const { attachments, resolveImageAccess, maxImages, maxRequestImageBytes } = images;
  const requestImagePolicy = images.requestImagePolicy ?? {
    maxPixels: DEFAULT_REQUEST_IMAGE_PIXEL_BUDGET,
    maxBytes: DEFAULT_REQUEST_IMAGE_MAX_BYTES
  };
  assertSupportedHistory(options.messages);
  const split = splitSystemPrompt(options);
  const projection = {
    maxImages,
    maxBytes: maxRequestImageBytes,
    placeholder: (ref) => offloadedImageText(ref, resolveImageAccess(ref))
  };
  const requestMessages = projectRequestImages(split.messages, {
    ...projection,
    exact: false,
    byteLength: (ref) => Math.min(ref.bytes, requestImagePolicy.maxBytes)
  });
  const requestImages = await prepareRequestImages(requestMessages, attachments, requestImagePolicy, options.signal, maxRequestImageBytes, (versions) => {
    projectRequestImages(requestMessages, {
      ...projection,
      exact: true,
      byteLength: (ref) => versions.get(ref.attachmentId)?.bytes ?? 0
    });
  });
  const exactMessages = projectRequestImages(requestMessages, {
    ...projection,
    exact: true,
    byteLength: (ref) => requestImages.get(ref.attachmentId).bytes
  });
  const toolNames = /* @__PURE__ */ new Map();
  const usageContexts = /* @__PURE__ */ new Map();
  const messages = [];
  for (const message of exactMessages) {
    if (message.role === "tool") {
      const tool = message;
      const content2 = await userContent(tool.content, requestImages, resolveImageAccess);
      messages.push({
        role: "toolResult",
        toolCallId: tool.toolCallId,
        toolName: toolNames.get(tool.toolCallId) ?? "unknown",
        content: typeof content2 === "string" ? [{ type: "text", text: content2 || "(no output)" }] : content2,
        isError: tool.isError ?? false,
        timestamp: 0
      });
      continue;
    }
    if (message.role === "system") {
      messages.push({ role: "user", content: flattenText(message), timestamp: 0 });
      continue;
    }
    if (message.role === "assistant") {
      appendAssistant(message, messages, toolNames, usageContexts, onReplayDegrade);
      continue;
    }
    const content = await userContent(message.content, requestImages, resolveImageAccess);
    messages.push({ role: "user", content, timestamp: 0 });
  }
  return piContext(split.systemPrompt, options, messages, usageContexts);
}
function mapUsage(usage) {
  return {
    inputTokens: usage.input,
    outputTokens: usage.output,
    totalTokens: usage.totalTokens,
    ...usage.cacheRead > 0 ? { cacheReadTokens: usage.cacheRead } : {},
    ...usage.cacheWrite > 0 ? { cacheWriteTokens: usage.cacheWrite } : {}
  };
}
function hasUsage(usage) {
  return usage.input > 0 || usage.output > 0 || usage.cacheRead > 0 || usage.cacheWrite > 0 || usage.totalTokens > 0;
}
function classifyPiAiError(message) {
  if (isQuotaExceededError(message)) return QUOTA_EXCEEDED_CODE;
  if (/\b(?:401|403)\b/.test(message)) return "AUTH";
  if (/\b429\b|rate.?limit/i.test(message)) return "RATE_LIMIT";
  if (/\b413\b|failed to buffer the request body:\s*length limit exceeded|payload too large|request body too large/i.test(message)) return "INVALID_REQUEST";
  if (/\b400\b|invalid.?request/i.test(message)) return "INVALID_REQUEST";
  if (/\b5\d\d\b/.test(message)) return "SERVER";
  if (/the model could not complete this request/i.test(message)) return "SERVER";
  if (/model is unavailable right now|unavailable right now\. please retry/i.test(message)) return "SERVER";
  if (/\btime(?:d)?\s*out\b|timeout/i.test(message)) return "TIMEOUT";
  if (/stream ended (?:before|without)\b/i.test(message)) return "TRANSPORT";
  if (/\b(?:network|connection|socket|fetch)\b|\bECONN[A-Z]+\b/i.test(message) || /\b(?:other side closed|HTTP2 request did not get a response|WebSocket closed unexpectedly)\b/i.test(message) || /\bterminated\b|premature close/i.test(message)) {
    return "TRANSPORT";
  }
  return "PI_AI_ERROR";
}
var MIN_ANSWER_ALLOWANCE = 1024;
function mapStopReason(message, contextWindow, reservedMaxTokens) {
  const piAiOverflow = isContextOverflow(message, contextWindow);
  const harnessOverflow = message.stopReason === "error" && message.errorMessage !== void 0 && isKodoContextCapacityError(message.errorMessage);
  if (piAiOverflow || harnessOverflow) {
    return {
      kind: "error",
      failure: {
        message: message.errorMessage ?? `pi-ai detected context overflow for model "${message.model}"`,
        code: CONTEXT_WINDOW_EXCEEDED_CODE
      }
    };
  }
  switch (message.stopReason) {
    case "stop":
      if (message.content.length === 0) {
        return {
          kind: "error",
          failure: {
            message: `model "${message.model}" returned a completed response with no content`,
            code: EMPTY_RESPONSE_CODE
          }
        };
      }
      return { kind: "stop" };
    case "length":
      if (message.content.length === 0) {
        const raiseOutputLimit = reservedMaxTokens !== void 0 && (reservedMaxTokens <= MIN_ANSWER_ALLOWANCE || message.usage.output >= reservedMaxTokens);
        return {
          kind: "error",
          failure: {
            message: raiseOutputLimit ? `model "${message.model}" produced no content at its ${reservedMaxTokens}-token output allowance. Increase this model's "max output" in the plugin settings, then retry` : `model "${message.model}" produced no content at the output cap${contextWindow === void 0 ? "" : ` in a ${contextWindow}-token window`}. The prompt may leave too little room for an answer. Compact the context (/compact) or lower this model's "max output" in the plugin settings, then retry`,
            code: "INVALID_REQUEST"
          }
        };
      }
      return { kind: "max-tokens" };
    case "toolUse":
      return { kind: "tool-calls" };
    case "pending":
      return {
        kind: "error",
        failure: { message: `pi-ai stream for model "${message.model}" ended pending`, code: "PI_AI_ERROR" }
      };
    case "deferred":
      return {
        kind: "error",
        failure: { message: `pi-ai deferred response for model "${message.model}" is not supported`, code: "PI_AI_ERROR" }
      };
    case "aborted":
      return {
        kind: "aborted",
        failure: { message: message.errorMessage ?? "pi-ai stream aborted", code: "ABORTED" }
      };
    case "error": {
      const text = message.errorMessage ?? "pi-ai stream error";
      return { kind: "error", failure: { message: text, code: classifyPiAiError(text) } };
    }
  }
}
async function* toStreamChunks(events, contextWindow, callerSignal, requestedModel, requestedProvider, reservedMaxTokens, usageContext) {
  const toolIds = /* @__PURE__ */ new Map();
  for await (const event of events) {
    switch (event.type) {
      case "start":
        break;
      case "text_start":
        yield { type: "block-start", index: event.contentIndex, blockType: "text" };
        break;
      case "text_delta":
        yield { type: "text-delta", index: event.contentIndex, text: event.delta };
        break;
      case "text_end":
        yield { type: "block-end", index: event.contentIndex, block: { type: "text", text: event.content } };
        break;
      case "thinking_start":
        yield { type: "block-start", index: event.contentIndex, blockType: "reasoning" };
        break;
      case "thinking_delta":
        yield { type: "reasoning-delta", index: event.contentIndex, text: event.delta };
        break;
      case "thinking_end":
        yield { type: "block-end", index: event.contentIndex, block: { type: "reasoning", text: event.content } };
        break;
      case "toolcall_start": {
        const partial = event.partial.content[event.contentIndex];
        const id = partial?.type === "toolCall" ? partial.id : "";
        const name2 = partial?.type === "toolCall" ? partial.name : "";
        toolIds.set(event.contentIndex, { id, name: name2 });
        yield { type: "block-start", index: event.contentIndex, blockType: "tool-call" };
        break;
      }
      case "toolcall_delta": {
        const known = toolIds.get(event.contentIndex);
        yield {
          type: "tool-call-delta",
          index: event.contentIndex,
          id: brandString(known?.id ?? ""),
          ...known?.name !== void 0 && known.name.length > 0 ? { name: known.name } : {},
          argumentsDelta: event.delta
        };
        break;
      }
      case "toolcall_end":
        yield {
          type: "block-end",
          index: event.contentIndex,
          block: {
            type: "tool-call",
            id: brandString(event.toolCall.id),
            name: event.toolCall.name,
            // pi-ai hands back the PARSED arguments; the harness vocabulary
            // keeps the raw string.
            arguments: JSON.stringify(event.toolCall.arguments)
          }
        };
        break;
      case "done": {
        const reason = mapStopReason(event.message, contextWindow, reservedMaxTokens);
        if (reason.kind !== "error" || hasUsage(event.message.usage)) {
          yield { type: "usage", usage: mapUsage(event.message.usage) };
        }
        yield {
          type: "finish",
          reason,
          replayState: toPiReplayState(event.message, requestedModel, requestedProvider, usageContext)
        };
        return;
      }
      case "error":
        if (hasUsage(event.error.usage)) yield { type: "usage", usage: mapUsage(event.error.usage) };
        yield {
          type: "finish",
          reason: mapStopReason(
            callerSignal?.aborted ? { ...event.error, stopReason: "aborted" } : event.error,
            contextWindow,
            reservedMaxTokens
          )
        };
        return;
      default: {
        const unsupported = event;
        throw new LlmError(`Unsupported pi-ai stream event: ${unsupported.type}`, "UNSUPPORTED_CONTENT");
      }
    }
  }
  throw new LlmError("pi-ai event stream ended without done/error", "STREAM_CLOSED");
}

// src/credits.ts
import { request as undiciRequest } from "undici";
var USED = "x-openkodo-credits-used-micros";
var REMAINING = "x-openkodo-credits-remaining-micros";
var MODEL = "x-openkodo-model";
var REQUEST_ID = "x-openkodo-request-id";
var UNSUPPORTED_BODY = Symbol("unsupported request body");
function first(value) {
  if (Array.isArray(value)) return value[0];
  return typeof value === "string" ? value : void 0;
}
function micros2(value) {
  const raw = first(value)?.trim();
  if (raw === void 0 || !/^\d+$/.test(raw)) return void 0;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : void 0;
}
function label(value, max) {
  const raw = first(value)?.trim();
  if (raw === void 0 || raw.length === 0 || raw.length > max || /[\u0000-\u001f\u007f]/.test(raw)) return void 0;
  return raw;
}
function creditsOf(read) {
  const usedMicros = micros2(read(USED));
  const remainingMicros = micros2(read(REMAINING));
  if (usedMicros === void 0 || remainingMicros === void 0) return void 0;
  const credits = { usedMicros, remainingMicros, at: Date.now() };
  const model = label(read(MODEL), 128);
  if (model !== void 0) credits.model = model;
  const requestId = label(read(REQUEST_ID), 128);
  if (requestId !== void 0) credits.requestId = requestId;
  return credits;
}
function requestBodyOf(init) {
  const body = init?.body;
  if (body === void 0 || body === null) return null;
  if (typeof body === "string") return body;
  if (body instanceof URLSearchParams) return body.toString();
  if (body instanceof Uint8Array) return body;
  return UNSUPPORTED_BODY;
}
var NULL_BODY_STATUS = /* @__PURE__ */ new Set([101, 204, 205, 304]);
function creditObservingFetch(base, dispatcher, onCredits) {
  return async (input, init) => {
    if (input instanceof Request) return base(input, init);
    const url = input instanceof URL ? input.href : input;
    if (!/^https?:\/\//i.test(url)) return base(input, init);
    const body = requestBodyOf(init);
    if (body === UNSUPPORTED_BODY) return base(input, init);
    const headers = new Headers(init?.headers);
    if (!headers.has("accept-encoding")) headers.set("accept-encoding", "identity");
    let data;
    try {
      data = await undiciRequest(url, {
        method: init?.method ?? "GET",
        headers: Object.fromEntries(headers.entries()),
        body,
        signal: init?.signal ?? void 0,
        dispatcher: dispatcher(),
        // The plugin owns every deadline; undici's own limits would only race them.
        headersTimeout: null,
        bodyTimeout: null
      });
    } catch (error) {
      if (error instanceof TypeError) throw error;
      throw new TypeError("fetch failed", { cause: error });
    }
    const trailers = data.trailers;
    let emitted = false;
    const emit = () => {
      if (emitted) return;
      const credits = creditsOf((name2) => trailers[name2] ?? data.headers[name2]);
      if (credits === void 0) return;
      emitted = true;
      try {
        onCredits(credits);
      } catch {
      }
    };
    if (NULL_BODY_STATUS.has(data.statusCode)) {
      emit();
      return new Response(null, {
        status: data.statusCode,
        statusText: data.statusText,
        headers: data.headers
      });
    }
    emit();
    let iterator;
    const stream4 = new ReadableStream({
      async pull(controller) {
        iterator ??= data.body[Symbol.asyncIterator]();
        try {
          const { done, value } = await iterator.next();
          if (done) {
            emit();
            controller.close();
            return;
          }
          controller.enqueue(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
        } catch (error) {
          emit();
          controller.error(error);
        }
      },
      cancel(reason) {
        data.body.destroy(reason instanceof Error ? reason : void 0);
      }
    });
    return new Response(stream4, {
      status: data.statusCode,
      statusText: data.statusText,
      headers: data.headers
    });
  };
}

// node_modules/openkodo-pi-ai/dist/api/anthropic-messages.js
var anthropic_messages_exports = {};
__export(anthropic_messages_exports, {
  anthropicMessagesStreams: () => anthropicMessagesStreams,
  stream: () => stream,
  streamSimple: () => streamSimple
});
import Anthropic, {} from "@anthropic-ai/sdk";

// node_modules/openkodo-pi-ai/dist/env-api-keys.js
var __rewriteRelativeImportExtension = function(path, preserveJsx) {
  if (typeof path === "string" && /^\.\.?\//.test(path)) {
    return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function(m, tsx, d, ext, cm) {
      return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : d + ext + "." + cm.toLowerCase() + "js";
    });
  }
  return path;
};
var _existsSync = null;
var _homedir = null;
var _join = null;
var dynamicImport = (specifier) => import(__rewriteRelativeImportExtension(specifier));
var NODE_FS_SPECIFIER = "node:fs";
var NODE_OS_SPECIFIER = "node:os";
var NODE_PATH_SPECIFIER = "node:path";
if (typeof process !== "undefined" && (process.versions?.node || process.versions?.bun)) {
  dynamicImport(NODE_FS_SPECIFIER).then((m) => {
    _existsSync = m.existsSync;
  });
  dynamicImport(NODE_OS_SPECIFIER).then((m) => {
    _homedir = m.homedir;
  });
  dynamicImport(NODE_PATH_SPECIFIER).then((m) => {
    _join = m.join;
  });
}
var ANTHROPIC_FEDERATION_RULE_ID_ENV = "ANTHROPIC_FEDERATION_RULE_ID";
var ANTHROPIC_ORGANIZATION_ID_ENV = "ANTHROPIC_ORGANIZATION_ID";
var ANTHROPIC_SERVICE_ACCOUNT_ID_ENV = "ANTHROPIC_SERVICE_ACCOUNT_ID";
var ANTHROPIC_IDENTITY_TOKEN_FILE_ENV = "ANTHROPIC_IDENTITY_TOKEN_FILE";
var ANTHROPIC_WORKSPACE_ID_ENV = "ANTHROPIC_WORKSPACE_ID";

// node_modules/openkodo-pi-ai/dist/utils/error-body.js
var MAX_PROVIDER_ERROR_BODY_CHARS = 4e3;
function normalizeProviderError(error) {
  if (!(error instanceof Error)) {
    return { message: safeJsonStringify2(error), messageCarriesBody: false };
  }
  const sdkError = error;
  const status = extractStatus(sdkError);
  const body = extractBody(sdkError);
  const messageCarriesBody = body === void 0 || error.message.includes(body);
  const message = status === void 0 && body === void 0 ? withCauseDetail2(error) : error.message;
  return {
    status,
    body,
    message,
    messageCarriesBody
  };
}
var MAX_CAUSE_DEPTH = 5;
function withCauseDetail2(error) {
  let deepest;
  let current = error.cause;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH && current instanceof Error; depth++) {
    deepest = current;
    current = current.cause;
  }
  if (!deepest)
    return error.message;
  let detail = (deepest.message || deepest.name).trim();
  const code = deepest.code;
  if ((typeof code === "string" || typeof code === "number") && !detail.includes(String(code))) {
    detail = detail ? `${detail} (${code})` : String(code);
  }
  if (!detail || error.message.includes(detail))
    return error.message;
  return error.message ? `${error.message}: ${detail}` : detail;
}
function extractStatus(error) {
  if (typeof error.statusCode === "number")
    return error.statusCode;
  if (typeof error.status === "number")
    return error.status;
  if (typeof error.$metadata?.httpStatusCode === "number")
    return error.$metadata.httpStatusCode;
  if (typeof error.$response?.statusCode === "number")
    return error.$response.statusCode;
  return void 0;
}
function extractBody(error) {
  const bodyText = pickBodyText(error);
  if (bodyText === void 0)
    return void 0;
  const trimmed = bodyText.trim();
  if (trimmed.length === 0)
    return void 0;
  return truncateErrorText(trimmed, MAX_PROVIDER_ERROR_BODY_CHARS);
}
function pickBodyText(error) {
  if (typeof error.body === "string")
    return error.body;
  if (isPlainNonEmptyObject(error.error))
    return safeJsonStringify2(error.error);
  const responseBody = error.$response?.body;
  if (typeof responseBody === "string")
    return responseBody;
  if (isReadableStreamLike(responseBody))
    return void 0;
  if (isPlainNonEmptyObject(responseBody))
    return safeJsonStringify2(responseBody);
  return void 0;
}
function isReadableStreamLike(value) {
  return typeof value === "object" && value !== null && "pipe" in value && typeof value.pipe === "function";
}
function isPlainNonEmptyObject(value) {
  if (typeof value !== "object" || value === null)
    return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null)
    return false;
  return Object.keys(value).length > 0;
}
function formatProviderError(norm, prefix) {
  if (norm.messageCarriesBody || norm.status === void 0 || norm.body === void 0) {
    return prefix !== void 0 && norm.status !== void 0 ? `${prefix} (${norm.status}): ${norm.message}` : norm.message;
  }
  return prefix !== void 0 ? `${prefix} (${norm.status}): ${norm.body}` : `${norm.status}: ${norm.body}`;
}
function truncateErrorText(text, maxChars) {
  if (text.length <= maxChars)
    return text;
  return `${ownedSlice(text, 0, maxChars)}... [truncated ${text.length - maxChars} chars]`;
}
function safeJsonStringify2(value) {
  try {
    const serialized = JSON.stringify(value);
    return serialized === void 0 ? String(value) : serialized;
  } catch {
    return String(value);
  }
}

// node_modules/openkodo-pi-ai/dist/utils/hash.js
function shortHash(str) {
  let h1 = 3735928559;
  let h2 = 1103547991;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

// node_modules/openkodo-pi-ai/dist/utils/headers.js
function headersToRecord(headers) {
  const result = {};
  for (const [key, value] of headers.entries()) {
    result[key] = value;
  }
  return result;
}

// node_modules/openkodo-pi-ai/dist/utils/openrouter-cost.js
function isValidCost(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
function isOpenRouterModel(model) {
  return model.provider === "openrouter" || model.baseUrl.includes("openrouter.ai");
}
function applyOpenRouterReportedCost(usage, reported) {
  if (!isValidCost(reported.cost))
    return;
  if (reported.is_byok === false) {
    usage.cost.total = reported.cost;
    usage.cost.totalFromProvider = true;
    return;
  }
  if (reported.is_byok === true) {
    const details = reported.cost_details;
    if (!details)
      return;
    let upstreamCost = details.upstream_inference_cost;
    if (upstreamCost === null) {
      if (!isValidCost(details.upstream_inference_prompt_cost) || !isValidCost(details.upstream_inference_completions_cost)) {
        return;
      }
      upstreamCost = details.upstream_inference_prompt_cost + details.upstream_inference_completions_cost;
    }
    if (!isValidCost(upstreamCost))
      return;
    usage.cost.total = reported.cost + upstreamCost;
    usage.cost.totalFromProvider = true;
  }
}

// node_modules/openkodo-pi-ai/dist/utils/provider-retry.js
var DEFAULT_MAX_RETRY_DELAY_MS = 6e4;
function isProviderError(error) {
  if (!(error instanceof Error) || !("status" in error) || !("headers" in error))
    return false;
  return (error.status === void 0 || typeof error.status === "number") && (error.headers === void 0 || error.headers instanceof Headers);
}
function isRetryableProviderError(error) {
  const shouldRetry = error.headers?.get("x-should-retry");
  if (shouldRetry === "true")
    return true;
  if (shouldRetry === "false")
    return false;
  if (error.status === void 0)
    return true;
  return error.status === 408 || error.status === 409 || error.status === 429 || typeof error.status === "number" && error.status >= 500;
}
function validateServerRetryDelayMs(delayMs, maxRetryDelayMs, providerErrorMessage) {
  const maxDelayMs = maxRetryDelayMs ?? DEFAULT_MAX_RETRY_DELAY_MS;
  if (maxDelayMs > 0 && delayMs > maxDelayMs) {
    throw new Error(`Server requested ${Math.ceil(delayMs / 1e3)}s retry delay (max: ${Math.ceil(maxDelayMs / 1e3)}s). ${providerErrorMessage}`);
  }
  return delayMs;
}
function getRetryDelayMs(error, retryIndex, maxRetryDelayMs) {
  const retryAfterMs = error.headers?.get("retry-after-ms");
  if (retryAfterMs) {
    const value = Number.parseFloat(retryAfterMs);
    if (Number.isFinite(value))
      return validateServerRetryDelayMs(value, maxRetryDelayMs, error.message);
  }
  const retryAfter = error.headers?.get("retry-after");
  if (retryAfter) {
    const seconds = Number.parseFloat(retryAfter);
    const delayMs = Number.isNaN(seconds) ? Date.parse(retryAfter) - Date.now() : seconds * 1e3;
    if (Number.isFinite(delayMs))
      return validateServerRetryDelayMs(delayMs, maxRetryDelayMs, error.message);
  }
  const exponentialDelay = Math.min(0.5 * 2 ** retryIndex, 8) * 1e3;
  return exponentialDelay * (1 - Math.random() * 0.25);
}
function createAbortError() {
  const error = new Error("Request aborted");
  error.name = "AbortError";
  return error;
}
function abortableSleep(ms, signal) {
  return new Promise((resolve2, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timeout);
      reject(createAbortError());
    };
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve2();
    }, Math.max(0, ms));
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
async function retryProviderRequest(request, options = {}) {
  const maxRetries = options.maxRetries ?? 0;
  let retriesRemaining = maxRetries;
  for (; ; ) {
    try {
      return await request();
    } catch (error) {
      if (options.signal?.aborted)
        throw createAbortError();
      if (isProviderError(error) && error.status !== void 0) {
        const headers = error.headers ? headersToRecord(error.headers) : {};
        await options.onErrorResponse?.({ status: error.status, headers });
      }
      if (retriesRemaining <= 0 || !isProviderError(error) || !isRetryableProviderError(error))
        throw error;
      if (error.status !== void 0 && options.noRetryStatuses?.includes(error.status))
        throw error;
      const retryIndex = maxRetries - retriesRemaining;
      retriesRemaining--;
      await abortableSleep(getRetryDelayMs(error, retryIndex, options.maxRetryDelayMs), options.signal);
    }
  }
}

// node_modules/openkodo-pi-ai/dist/utils/sanitize-unicode.js
function sanitizeSurrogates(text) {
  return text.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}

// node_modules/openkodo-pi-ai/dist/utils/sse.js
var SseDecoder = class {
  decoder = new TextDecoder();
  /** The incomplete last line. */
  pendingLine = "";
  /** The last text ended with CR, so a leading LF of the next text completes that CRLF. */
  skipLeadingLf = false;
  event = null;
  data = [];
  raw = [];
  /** Takes the next bytes and returns the events they complete. */
  push(bytes) {
    return this.decodeText(this.decoder.decode(bytes, { stream: true }));
  }
  /** Ends the stream and returns the remaining events, including a last one the stream ended without a blank line. */
  end() {
    const events = this.decodeText(this.decoder.decode());
    if (this.pendingLine)
      this.decodeLine(this.pendingLine);
    this.pendingLine = "";
    this.skipLeadingLf = false;
    const last = this.flush();
    if (last)
      events.push(last);
    return events;
  }
  decodeText(text) {
    const events = [];
    let start = this.skipLeadingLf && text.startsWith("\n") ? 1 : 0;
    if (text.length > 0)
      this.skipLeadingLf = false;
    for (let i = start; i < text.length; i++) {
      const char = text[i];
      if (char !== "\r" && char !== "\n")
        continue;
      const event = this.decodeLine(this.pendingLine + text.slice(start, i));
      if (event)
        events.push(event);
      this.pendingLine = "";
      if (char === "\r") {
        if (i + 1 === text.length)
          this.skipLeadingLf = true;
        else if (text[i + 1] === "\n")
          i++;
      }
      start = i + 1;
    }
    this.pendingLine += text.slice(start);
    return events;
  }
  decodeLine(line) {
    if (line === "")
      return this.flush();
    this.raw.push(line);
    if (line.startsWith(":"))
      return void 0;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" "))
      value = value.slice(1);
    if (field === "event")
      this.event = value;
    else if (field === "data")
      this.data.push(value);
    return void 0;
  }
  flush() {
    if (!this.event && this.data.length === 0) {
      this.event = null;
      this.raw = [];
      return void 0;
    }
    const event = { event: this.event, data: this.data.join("\n"), raw: this.raw };
    this.event = null;
    this.data = [];
    this.raw = [];
    return event;
  }
};

// node_modules/openkodo-pi-ai/dist/api/constrained-sampling.js
var UnsupportedStrictJsonSchemaError = class extends Error {
};
var UNSUPPORTED_STRICT_SCHEMA_KEYS = [
  "$ref",
  "$defs",
  "definitions",
  "allOf",
  "oneOf",
  "patternProperties",
  "dependentSchemas",
  "dependencies",
  "unevaluatedProperties",
  "propertyNames",
  "contains",
  "prefixItems",
  "not",
  "if",
  "then",
  "else"
];
function isJsonSchemaObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isStructuredSchema(schema) {
  if (!isJsonSchemaObject(schema))
    return false;
  const types = typeof schema.type === "string" ? [schema.type] : Array.isArray(schema.type) ? schema.type : [];
  return types.includes("object") || types.includes("array") || schema.properties !== void 0 || schema.items !== void 0;
}
function schemaAllowsNull(schema) {
  if (!isJsonSchemaObject(schema))
    return false;
  if (schema.type === "null" || Array.isArray(schema.type) && schema.type.includes("null"))
    return true;
  if (schema.const === null || Array.isArray(schema.enum) && schema.enum.includes(null))
    return true;
  return Array.isArray(schema.anyOf) && schema.anyOf.some((variant) => schemaAllowsNull(variant));
}
function makeJsonSchemaNodeStrict(schema, isUnsupportedKeyword) {
  if (!isJsonSchemaObject(schema)) {
    throw new UnsupportedStrictJsonSchemaError("boolean schemas are unsupported");
  }
  for (const key of UNSUPPORTED_STRICT_SCHEMA_KEYS) {
    if (schema[key] !== void 0) {
      throw new UnsupportedStrictJsonSchemaError(`${key} schemas are unsupported`);
    }
  }
  if (isUnsupportedKeyword) {
    for (const [key, value] of Object.entries(schema)) {
      if (isUnsupportedKeyword(key, value)) {
        throw new UnsupportedStrictJsonSchemaError(`${key}: ${JSON.stringify(value)} is unsupported`);
      }
    }
  }
  if (schema.type === void 0 && schema.anyOf === void 0 && schema.enum === void 0) {
    throw new UnsupportedStrictJsonSchemaError("schemas without a type are unsupported");
  }
  if (schema.anyOf !== void 0) {
    if (!Array.isArray(schema.anyOf) || schema.anyOf.length === 0) {
      throw new UnsupportedStrictJsonSchemaError("anyOf must contain at least one schema");
    }
    for (const variant of schema.anyOf) {
      if (isStructuredSchema(variant)) {
        throw new UnsupportedStrictJsonSchemaError("object and array unions are unsupported");
      }
      makeJsonSchemaNodeStrict(variant, isUnsupportedKeyword);
    }
  }
  if (schema.items !== void 0) {
    if (Array.isArray(schema.items)) {
      throw new UnsupportedStrictJsonSchemaError("tuple schemas are unsupported");
    }
    makeJsonSchemaNodeStrict(schema.items, isUnsupportedKeyword);
  }
  const isObjectSchema = schema.type === "object";
  if (schema.properties !== void 0 && !isObjectSchema) {
    throw new UnsupportedStrictJsonSchemaError("properties require type object");
  }
  if (!isObjectSchema)
    return;
  if (schema.additionalProperties !== void 0 && schema.additionalProperties !== false) {
    throw new UnsupportedStrictJsonSchemaError("schema-valued or true additionalProperties is unsupported");
  }
  if (schema.properties !== void 0 && !isJsonSchemaObject(schema.properties)) {
    throw new UnsupportedStrictJsonSchemaError("object properties must be a schema map");
  }
  if (schema.required !== void 0 && (!Array.isArray(schema.required) || schema.required.some((key) => typeof key !== "string"))) {
    throw new UnsupportedStrictJsonSchemaError("object required must be a string array");
  }
  const properties = schema.properties ?? {};
  const propertyNames = Object.keys(properties);
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  if ([...required].some((key) => !propertyNames.includes(key))) {
    throw new UnsupportedStrictJsonSchemaError("required contains an unknown property");
  }
  for (const [key, property] of Object.entries(properties)) {
    makeJsonSchemaNodeStrict(property, isUnsupportedKeyword);
    if (!required.has(key) && !schemaAllowsNull(property)) {
      properties[key] = { anyOf: [property, { type: "null" }] };
    }
  }
  schema.required = propertyNames;
  schema.additionalProperties = false;
}
function makeStrictJsonSchema(schema, isUnsupportedKeyword) {
  const cloned = structuredClone(schema);
  if (!isJsonSchemaObject(cloned)) {
    throw new UnsupportedStrictJsonSchemaError("root schema must have type object");
  }
  makeJsonSchemaNodeStrict(cloned, isUnsupportedKeyword);
  if (cloned.type !== "object") {
    throw new UnsupportedStrictJsonSchemaError("root schema must have type object");
  }
  return cloned;
}
function prefersJsonSchemaStrictSampling(tool) {
  const config = tool.constrainedSampling;
  return !!config && config.type === "json_schema" && config.strict === "prefer";
}
function getJsonSchemaToolParameters(tool, strict) {
  return strict === true ? makeStrictJsonSchema(tool.parameters) : tool.parameters;
}
function getGrammarToolInput(toolName, arguments_, inputProperty) {
  const input = arguments_[inputProperty];
  if (typeof input !== "string") {
    throw new Error(`Grammar tool call "${toolName}" requires argument "${inputProperty}" to be a string.`);
  }
  return input;
}
function appendGrammarToolInputJsonDelta(buffer, inputProperty, inputDelta) {
  if (buffer.closed) {
    throw new Error(`grammar tool input for property "${inputProperty}" changed after it was closed`);
  }
  if (inputDelta.length === 0)
    return void 0;
  buffer.input += inputDelta;
  return grammarToolInputJsonStart(buffer, inputProperty) + JSON.stringify(inputDelta).slice(1, -1);
}
function closeGrammarToolInputJson(buffer, inputProperty, finalInput) {
  if (buffer.closed) {
    if (finalInput === void 0 || finalInput === buffer.input)
      return void 0;
    throw new Error(`grammar tool input for property "${inputProperty}" changed after it was closed`);
  }
  if (finalInput !== void 0 && !finalInput.startsWith(buffer.input)) {
    throw new Error(`grammar tool input for property "${inputProperty}" changed non-monotonically`);
  }
  const rest = finalInput === void 0 ? "" : finalInput.slice(buffer.input.length);
  if (finalInput !== void 0)
    buffer.input = finalInput;
  buffer.closed = true;
  return `${grammarToolInputJsonStart(buffer, inputProperty)}${JSON.stringify(rest).slice(1, -1)}"}`;
}
function grammarToolInputJsonStart(buffer, inputProperty) {
  if (buffer.started)
    return "";
  buffer.started = true;
  return `{${JSON.stringify(inputProperty)}:"`;
}
function inferGrammarInputProperty(tool) {
  const schema = tool.parameters;
  if (schema.type !== "object") {
    throw new Error("grammar constrained sampling requires an object parameter schema");
  }
  if (!Array.isArray(schema.required) || schema.required.length !== 1 || typeof schema.required[0] !== "string") {
    throw new Error("grammar constrained sampling requires exactly one required string property");
  }
  const inputProperty = schema.required[0];
  if (!schema.properties?.[inputProperty]) {
    throw new Error(`grammar constrained sampling requires a properties entry for ${inputProperty}`);
  }
  if (schema.properties[inputProperty]?.type !== "string") {
    throw new Error(`grammar constrained sampling property ${inputProperty} must have type string`);
  }
  return inputProperty;
}
function resolveJsonSchemaStrictSampling(tool, supportsStrictMode, isUnsupportedKeyword) {
  const config = tool.constrainedSampling;
  if (!config || config.type !== "json_schema")
    return void 0;
  if (supportsStrictMode) {
    try {
      makeStrictJsonSchema(tool.parameters, isUnsupportedKeyword);
      return true;
    } catch (error) {
      if (!(error instanceof UnsupportedStrictJsonSchemaError))
        throw error;
      if (config.strict !== "require")
        return void 0;
      throw new Error(`Tool "${tool.name}" requires JSON-schema constrained sampling, but ${error.message}.`);
    }
  }
  if (config.strict === "require") {
    throw new Error(`Tool "${tool.name}" requires JSON-schema constrained sampling, but strict tools are unsupported.`);
  }
  return void 0;
}
function resolveGrammarConstrainedSampling(tool, supportsOpenAIGrammarTools) {
  const config = tool.constrainedSampling;
  if (!config || config.type !== "grammar") {
    return void 0;
  }
  if (!supportsOpenAIGrammarTools) {
    return void 0;
  }
  const larkDefinition = config.variants.openai_lark;
  const regexDefinition = config.variants.openai_regex;
  const hasLarkDefinition = typeof larkDefinition === "string" && larkDefinition.trim().length > 0;
  const hasRegexDefinition = typeof regexDefinition === "string" && regexDefinition.trim().length > 0;
  if (!hasLarkDefinition && !hasRegexDefinition) {
    throw new Error(`Tool "${tool.name}" cannot use grammar constrained sampling: no supported grammar variant was provided.`);
  }
  try {
    return {
      format: hasLarkDefinition ? "lark" : "regex",
      definition: hasLarkDefinition ? larkDefinition : regexDefinition,
      inputProperty: inferGrammarInputProperty(tool)
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Tool "${tool.name}" cannot use grammar constrained sampling: ${message}.`);
  }
}
function createGrammarToolInputProperties(tools, supportsOpenAIGrammarTools) {
  const properties = /* @__PURE__ */ new Map();
  for (const tool of tools ?? []) {
    const grammar = resolveGrammarConstrainedSampling(tool, supportsOpenAIGrammarTools);
    if (grammar) {
      properties.set(tool.name, grammar.inputProperty);
    }
  }
  return properties;
}

// node_modules/openkodo-pi-ai/dist/api/github-copilot-headers.js
function inferCopilotInitiator(messages) {
  const last = messages[messages.length - 1];
  return last && last.role !== "user" ? "agent" : "user";
}
function hasCopilotVisionInput(messages) {
  return messages.some((msg) => {
    if (msg.role === "user" && Array.isArray(msg.content)) {
      return msg.content.some((c) => c.type === "image");
    }
    if (msg.role === "toolResult" && Array.isArray(msg.content)) {
      return msg.content.some((c) => c.type === "image");
    }
    return false;
  });
}
function buildCopilotDynamicHeaders(params) {
  const headers = {
    "X-Initiator": inferCopilotInitiator(params.messages),
    "Openai-Intent": "conversation-edits"
  };
  if (params.hasImages) {
    headers["Copilot-Vision-Request"] = "true";
  }
  return headers;
}

// node_modules/openkodo-pi-ai/dist/api/simple-options.js
var CONTEXT_SAFETY_TOKENS = 4096;
var CONTEXT_SAFETY_RATIO = 0.15;
var MIN_OUTPUT_WITH_RATIO_MARGIN = 32768;
var MIN_MAX_TOKENS = 1;
function clampMaxTokensToContext(model, context, maxTokens) {
  if (model.contextWindow <= 0)
    return Math.max(MIN_MAX_TOKENS, maxTokens);
  const input = estimateContextTokens(context).tokens;
  const margin = Math.max(CONTEXT_SAFETY_TOKENS, Math.ceil(input * CONTEXT_SAFETY_RATIO));
  let room = model.contextWindow - input - margin;
  if (room < MIN_OUTPUT_WITH_RATIO_MARGIN) {
    room = Math.min(MIN_OUTPUT_WITH_RATIO_MARGIN, model.contextWindow - input - CONTEXT_SAFETY_TOKENS);
  }
  return Math.min(maxTokens, Math.max(MIN_MAX_TOKENS, room));
}
function resolveSamplingParams(model, thinkingLevel, requestParams) {
  const effectiveThinkingLevel = clampThinkingLevel(model, thinkingLevel);
  const thinkingLevelParams = model.samplingParamsByThinkingLevel?.[effectiveThinkingLevel];
  return model.samplingParams || thinkingLevelParams || requestParams ? { ...model.samplingParams, ...thinkingLevelParams, ...requestParams } : void 0;
}
function buildBaseOptions(model, context, options, apiKey) {
  const samplingParams = resolveSamplingParams(model, options?.reasoning ?? "off", options?.samplingParams);
  return {
    temperature: options?.temperature,
    samplingParams,
    maxTokens: clampMaxTokensToContext(model, context, options?.maxTokens ?? model.maxTokens),
    signal: options?.signal,
    telemetry: options?.telemetry,
    apiKey: apiKey || options?.apiKey,
    fetch: options?.fetch,
    transport: options?.transport,
    cacheRetention: options?.cacheRetention,
    sessionId: options?.sessionId,
    disableContinuation: options?.disableContinuation,
    headers: options?.headers,
    identity: options?.identity,
    onPayload: options?.onPayload,
    onResponse: options?.onResponse,
    onProviderStreamEvent: options?.onProviderStreamEvent,
    timeoutMs: options?.timeoutMs,
    websocketConnectTimeoutMs: options?.websocketConnectTimeoutMs,
    maxRetries: options?.maxRetries,
    maxRetryDelayMs: options?.maxRetryDelayMs,
    metadata: options?.metadata,
    env: options?.env
  };
}
var MIN_ANSWER_TOKENS = 1024;
var DEFAULT_THINKING_BUDGETS = {
  minimal: 1024,
  low: 2048,
  medium: 8192,
  high: 16384
};
function clampReasoning(effort) {
  return effort === "xhigh" || effort === "max" ? "high" : effort;
}
function thinkingBudgetForLevel(reasoningLevel, customBudgets) {
  const budgets = { ...DEFAULT_THINKING_BUDGETS, ...customBudgets };
  const level = clampReasoning(reasoningLevel);
  return budgets[level];
}
function clampThinkingBudgetToAnswerRoom(thinkingBudget, ceiling) {
  return Math.min(thinkingBudget, Math.max(0, ceiling - MIN_ANSWER_TOKENS));
}
function adjustMaxTokensForThinking(baseMaxTokens, modelMaxTokens, reasoningLevel, customBudgets) {
  let thinkingBudget = thinkingBudgetForLevel(reasoningLevel, customBudgets);
  const maxTokens = baseMaxTokens === void 0 ? modelMaxTokens : Math.min(baseMaxTokens + thinkingBudget, modelMaxTokens);
  if (maxTokens <= thinkingBudget) {
    thinkingBudget = clampThinkingBudgetToAnswerRoom(thinkingBudget, maxTokens);
  }
  return { maxTokens, thinkingBudget };
}

// node_modules/openkodo-pi-ai/dist/api/strict-tool-limits.js
var STRICT_TOOL_LIMIT_ERROR_MESSAGES = [
  "The compiled grammar is too large",
  "Too many strict tools (",
  "Schemas contains too many parameters with union types ("
];
function isStrictToolLimitErrorMessage(message) {
  return STRICT_TOOL_LIMIT_ERROR_MESSAGES.some((limitMessage) => message.includes(limitMessage));
}
var sessionsOverStrictToolLimits = /* @__PURE__ */ new Set();
var MAX_SESSIONS_OVER_STRICT_TOOL_LIMITS = 1e4;
function markStrictToolLimitsExceeded(sessionId) {
  if (sessionId === void 0)
    return;
  sessionsOverStrictToolLimits.add(sessionId);
  if (sessionsOverStrictToolLimits.size > MAX_SESSIONS_OVER_STRICT_TOOL_LIMITS) {
    const oldest = sessionsOverStrictToolLimits.values().next().value;
    if (oldest !== void 0)
      sessionsOverStrictToolLimits.delete(oldest);
  }
}
function hasExceededStrictToolLimits(sessionId) {
  return sessionId !== void 0 && sessionsOverStrictToolLimits.has(sessionId);
}
registerSessionResourceCleanup((sessionId) => {
  if (sessionId)
    sessionsOverStrictToolLimits.delete(sessionId);
  else
    sessionsOverStrictToolLimits.clear();
});

// node_modules/openkodo-pi-ai/dist/api/transform-messages.js
var NON_VISION_USER_IMAGE_PLACEHOLDER = "(image omitted: model does not support images)";
var NON_VISION_TOOL_IMAGE_PLACEHOLDER = "(tool image omitted: model does not support images)";
var ERROR_TOOL_IMAGE_PLACEHOLDER = "(image attached after the tool results)";
function splitErrorToolResultImages(msg) {
  if (!msg.isError)
    return void 0;
  const images = msg.content.filter((block) => block.type === "image");
  if (images.length === 0)
    return void 0;
  return {
    content: replaceImagesWithPlaceholder(msg.content, ERROR_TOOL_IMAGE_PLACEHOLDER),
    caption: `Images from the error result of tool call ${msg.toolCallId} (${msg.toolName}):`,
    images
  };
}
function replaceImagesWithPlaceholder(content, placeholder) {
  const result = [];
  let previousWasPlaceholder = false;
  for (const block of content) {
    if (block.type === "image") {
      if (!previousWasPlaceholder) {
        result.push({ type: "text", text: placeholder });
      }
      previousWasPlaceholder = true;
      continue;
    }
    result.push(block);
    previousWasPlaceholder = block.text === placeholder;
  }
  return result;
}
function downgradeUnsupportedImages(messages, model) {
  if (model.input.includes("image")) {
    return messages;
  }
  return messages.map((msg) => {
    if (msg.role === "user" && Array.isArray(msg.content)) {
      return {
        ...msg,
        content: replaceImagesWithPlaceholder(msg.content, NON_VISION_USER_IMAGE_PLACEHOLDER)
      };
    }
    if (msg.role === "toolResult") {
      return {
        ...msg,
        content: replaceImagesWithPlaceholder(msg.content, NON_VISION_TOOL_IMAGE_PLACEHOLDER)
      };
    }
    return msg;
  });
}
function transformMessages(messages, model, normalizeToolCallId2) {
  const toolCallIdMap = /* @__PURE__ */ new Map();
  const normalizedMessages = messages.map((msg) => msg.content == null ? { ...msg, content: [] } : msg);
  const imageAwareMessages = downgradeUnsupportedImages(normalizedMessages, model);
  const transformed = imageAwareMessages.map((msg) => {
    if (msg.role === "system" || msg.role === "user") {
      return msg;
    }
    if (msg.role === "toolResult") {
      const normalizedId = toolCallIdMap.get(msg.toolCallId);
      if (normalizedId && normalizedId !== msg.toolCallId) {
        return { ...msg, toolCallId: normalizedId };
      }
      return msg;
    }
    if (msg.role === "assistant") {
      const assistantMsg = msg;
      const isSameModel = assistantMsg.provider === model.provider && assistantMsg.api === model.api && assistantMsg.model === model.id;
      const transformedContent = assistantMsg.content.flatMap((block) => {
        if (block.type === "thinking") {
          if (!isSameModel)
            return [];
          if (block.redacted || block.thinkingSignature)
            return block;
          if (!block.thinking || block.thinking.trim() === "")
            return [];
          return block;
        }
        if (block.type === "text") {
          if (isSameModel)
            return block;
          return {
            type: "text",
            text: block.text
          };
        }
        if (block.type === "toolCall") {
          const toolCall = block;
          let normalizedToolCall = toolCall;
          if (!isSameModel && toolCall.thoughtSignature) {
            normalizedToolCall = { ...toolCall };
            delete normalizedToolCall.thoughtSignature;
          }
          if (!isSameModel && normalizeToolCallId2) {
            const normalizedId = normalizeToolCallId2(toolCall.id, model, assistantMsg);
            if (normalizedId !== toolCall.id) {
              toolCallIdMap.set(toolCall.id, normalizedId);
              normalizedToolCall = { ...normalizedToolCall, id: normalizedId };
            }
          }
          return normalizedToolCall;
        }
        return block;
      });
      return {
        ...assistantMsg,
        content: transformedContent
      };
    }
    return msg;
  });
  const result = [];
  let pendingToolCalls = [];
  let existingToolResultIds = /* @__PURE__ */ new Set();
  const heldSystemMessages = [];
  const closePendingToolCalls = () => {
    if (pendingToolCalls.length > 0) {
      for (const tc of pendingToolCalls) {
        if (!existingToolResultIds.has(tc.id)) {
          result.push({
            role: "toolResult",
            toolCallId: tc.id,
            toolName: tc.name,
            content: [{ type: "text", text: "No result provided" }],
            isError: true,
            timestamp: Date.now()
          });
        }
      }
      pendingToolCalls = [];
      existingToolResultIds = /* @__PURE__ */ new Set();
    }
    result.push(...heldSystemMessages);
    heldSystemMessages.length = 0;
  };
  for (let i = 0; i < transformed.length; i++) {
    const msg = transformed[i];
    if (msg.role === "assistant") {
      closePendingToolCalls();
      const assistantMsg = msg;
      if (assistantMsg.stopReason === "error" || assistantMsg.stopReason === "aborted") {
        continue;
      }
      const toolCalls = assistantMsg.content.filter((b) => b.type === "toolCall");
      if (toolCalls.length > 0) {
        pendingToolCalls = toolCalls;
        existingToolResultIds = /* @__PURE__ */ new Set();
      }
      result.push(msg);
    } else if (msg.role === "toolResult") {
      existingToolResultIds.add(msg.toolCallId);
      result.push(msg);
    } else if (msg.role === "system") {
      if (pendingToolCalls.length > 0) {
        heldSystemMessages.push(msg);
      } else {
        result.push(msg);
      }
    } else if (msg.role === "user") {
      closePendingToolCalls();
      result.push(msg);
    } else {
      result.push(msg);
    }
  }
  closePendingToolCalls();
  return result;
}

// node_modules/openkodo-pi-ai/dist/api/anthropic-messages.js
function resolveCacheRetention(cacheRetention, env) {
  if (cacheRetention) {
    return cacheRetention;
  }
  if (getProviderEnvValue("PI_CACHE_RETENTION", env) === "long") {
    return "long";
  }
  return "short";
}
function getCacheControl(model, cacheRetention, env) {
  const retention = resolveCacheRetention(cacheRetention, env);
  if (retention === "none") {
    return { retention };
  }
  const ttl = retention === "long" && getAnthropicCompat(model).supportsLongCacheRetention ? "1h" : void 0;
  return {
    retention,
    cacheControl: { type: "ephemeral", ...ttl && { ttl } }
  };
}
var claudeCodeVersion = "2.1.322";
var claudeCodeTools = [
  "Read",
  "Write",
  "Edit",
  "Bash",
  "Grep",
  "Glob",
  "AskUserQuestion",
  "EnterPlanMode",
  "ExitPlanMode",
  "KillShell",
  "NotebookEdit",
  "Skill",
  "Task",
  "TaskOutput",
  "TodoWrite",
  "WebFetch",
  "WebSearch"
];
var ccToolLookup = new Map(claudeCodeTools.map((t) => [t.toLowerCase(), t]));
var toClaudeCodeName = (name2) => ccToolLookup.get(name2.toLowerCase()) ?? name2;
var fromClaudeCodeName = (name2, tools) => {
  if (tools && tools.length > 0) {
    const lowerName = name2.toLowerCase();
    const matchedTool = tools.find((tool) => tool.name.toLowerCase() === lowerName);
    if (matchedTool)
      return matchedTool.name;
  }
  return name2;
};
function convertImageBlock(image) {
  return {
    type: "image",
    source: {
      type: "base64",
      media_type: image.mimeType,
      data: image.data
    }
  };
}
function convertContentBlocks(content) {
  const hasImages = content.some((c) => c.type === "image");
  if (!hasImages) {
    return sanitizeSurrogates(content.map((c) => c.text).join("\n"));
  }
  const blocks = content.map((block) => {
    if (block.type === "text") {
      return {
        type: "text",
        text: sanitizeSurrogates(block.text)
      };
    }
    return convertImageBlock(block);
  });
  const hasText = blocks.some((b) => b.type === "text");
  if (!hasText) {
    blocks.unshift({
      type: "text",
      text: "(see attached image)"
    });
  }
  return blocks;
}
var FINE_GRAINED_TOOL_STREAMING_BETA = "fine-grained-tool-streaming-2025-05-14";
var INTERLEAVED_THINKING_BETA = "interleaved-thinking-2025-05-14";
var SERVER_SIDE_FALLBACK_BETA = "server-side-fallback-2026-07-01";
var MID_CONVERSATION_OUTPUT_CONFIG_BETA = "mid-conversation-output-config-2026-07-01";
var THINKING_BINDING_CONTROLS_BETA = "thinking-binding-controls-2026-08-01";
var INLINE_TOOLS_BETA = "inline-tools-2026-09-15";
var MESSAGE_THREADS_BETA = "message-threads-2026-08-12";
var DEFERRED_TOOL_PLACEHOLDER = {
  name: "__pi_deferred_placeholder__",
  description: "Reserved placeholder. Never available. Never call this.",
  input_schema: { type: "object", properties: {}, required: [] },
  defer_loading: true
};
function shouldUseServerSideFallbackBeta(model) {
  return (model.compat?.allowedFallbackModels?.length ?? 0) > 0;
}
function getAnthropicCompat(model) {
  const isOpenRouter2 = model.provider === "openrouter" || model.baseUrl.includes("openrouter.ai");
  return {
    supportsEagerToolInputStreaming: model.compat?.supportsEagerToolInputStreaming ?? true,
    supportsLongCacheRetention: model.compat?.supportsLongCacheRetention ?? true,
    sendSessionAffinityHeaders: model.compat?.sendSessionAffinityHeaders ?? isOpenRouter2,
    sessionAffinityFormat: model.compat?.sessionAffinityFormat ?? (isOpenRouter2 ? "openrouter" : void 0),
    supportsCacheControlOnTools: model.compat?.supportsCacheControlOnTools ?? true,
    supportsTemperature: model.compat?.supportsTemperature ?? true,
    allowEmptySignature: model.compat?.allowEmptySignature ?? false,
    supportsStrictTools: model.compat?.supportsStrictTools ?? false,
    supportsMidConvoSystemMessages: model.compat?.supportsMidConvoSystemMessages ?? false,
    supportsMidConvoToolChanges: model.compat?.supportsMidConvoToolChanges ?? false,
    // Gateways that drop unknown request fields would silently turn a `continue` into a request
    // without the earlier conversation, so the default is limited to Anthropic's own endpoint.
    // Widen or remove this restriction once proxies generally forward the `thread` field.
    supportsMessageThreads: model.compat?.supportsMessageThreads ?? model.baseUrl.includes("api.anthropic.com")
  };
}
var threadState = /* @__PURE__ */ new Map();
var MAX_THREAD_STATE_ENTRIES = 1e4;
var NEW_THREAD_ERRORS = /* @__PURE__ */ new Set([
  "thread_not_found",
  "thread_already_continued",
  "thread_continue_in_flight",
  "thread_fingerprint_mismatch"
]);
function setThreadState(sessionId, value) {
  threadState.delete(sessionId);
  threadState.set(sessionId, value);
  if (threadState.size > MAX_THREAD_STATE_ENTRIES) {
    const oldest = threadState.keys().next().value;
    if (oldest !== void 0)
      threadState.delete(oldest);
  }
}
registerSessionResourceCleanup((sessionId) => {
  if (sessionId)
    threadState.delete(sessionId);
  else
    threadState.clear();
});
function hashThreadPrefix(model, params, messages) {
  const { system, tools, thinking, output_config, tool_choice, betas, fallbacks } = params;
  const settings = JSON.stringify([
    model.provider,
    model.baseUrl,
    params.model,
    system,
    tools,
    thinking,
    output_config,
    tool_choice,
    betas,
    fallbacks
  ]);
  const conversation = JSON.stringify(messages, (key, value) => {
    if (key === "cache_control")
      return void 0;
    if (key === "content" && typeof value === "string")
      return [{ type: "text", text: value }];
    return value;
  });
  return shortHash(settings + conversation);
}
function createThreadRequest(sessionId, params) {
  return { sessionId, body: { ...params, thread: { type: "create" } } };
}
function prepareThreadRequest(model, sessionId, params) {
  const state = threadState.get(sessionId);
  if (state === "off")
    return void 0;
  if (state !== void 0 && params.messages.length > state.prefixCount && hashThreadPrefix(model, params, params.messages.slice(0, state.prefixCount)) === state.prefixHash) {
    threadState.delete(sessionId);
    const { system: _system, tools: _tools, ...rest } = params;
    return {
      body: {
        ...rest,
        messages: params.messages.slice(state.prefixCount),
        thread: { type: "continue", previous_message_id: state.replyId }
      },
      sessionId
    };
  }
  return createThreadRequest(sessionId, params);
}
function getThreadErrorCode(error) {
  const body = error.error;
  const code = body?.error?.details?.error_code;
  return typeof code === "string" ? code : void 0;
}
async function sendThreadRequest(thread, params, send, output, signal) {
  try {
    return { response: await send(thread.body), thread };
  } catch (error) {
    if (signal?.aborted || !(error instanceof Anthropic.APIError))
      throw error;
    const errorCode = getThreadErrorCode(error);
    const startNewThread = errorCode !== void 0 && NEW_THREAD_ERRORS.has(errorCode);
    const threadsUnsupported = errorCode === "thread_unsupported_request" || errorCode === void 0 && error.status === 400 && error.message.includes("thread");
    if (!startNewThread && !threadsUnsupported)
      throw error;
    appendAssistantMessageDiagnostic(output, {
      type: "anthropic_thread_fallback",
      timestamp: Date.now(),
      error: { message: error.message },
      details: { reason: errorCode ?? String(error.status) }
    });
    if (startNewThread) {
      const created = createThreadRequest(thread.sessionId, params);
      return { response: await send(created.body), thread: created };
    }
    const response = await send(params);
    setThreadState(thread.sessionId, "off");
    return { response, thread: void 0 };
  }
}
function recordThreadReply(model, thread, params, output, claudeCodeToolNames, allowEmptySignature) {
  if (output.responseId === void 0 || output.responseModel !== void 0)
    return;
  const reply = convertMessages(transformMessages([output], model, normalizeToolCallId), claudeCodeToolNames, void 0, allowEmptySignature).messages.filter((message) => message.role === "assistant");
  const prefix = [...params.messages, ...reply];
  setThreadState(thread.sessionId, {
    prefixCount: prefix.length,
    prefixHash: hashThreadPrefix(model, params, prefix),
    replyId: output.responseId
  });
}
function mergeHeaders(...headerSources) {
  const merged = {};
  for (const headers of headerSources) {
    if (headers) {
      Object.assign(merged, headers);
    }
  }
  return merged;
}
function hasHeader(headers, name2) {
  if (!headers)
    return false;
  const expected = name2.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === expected && value !== null && value.trim().length > 0)
      return true;
  }
  return false;
}
function hasRequestAuth(apiKey, headers) {
  return !!apiKey || hasHeader(headers, "authorization") || hasHeader(headers, "x-api-key") || hasHeader(headers, "cf-aig-authorization");
}
function assertRequestAuth(provider, apiKey, headers) {
  if (!hasRequestAuth(apiKey, headers))
    throw new Error(`No API key for provider: ${provider}`);
}
var PiAnthropic = class extends Anthropic {
  _shouldResolveDefaultCredentials() {
    return false;
  }
};
function getAnthropicFederation(model, apiKey, headers, env) {
  if (model.provider !== "anthropic" || hasRequestAuth(apiKey, headers))
    return void 0;
  const federationRuleId = getProviderEnvValue(ANTHROPIC_FEDERATION_RULE_ID_ENV, env);
  const organizationId = getProviderEnvValue(ANTHROPIC_ORGANIZATION_ID_ENV, env);
  const identityTokenFile = getProviderEnvValue(ANTHROPIC_IDENTITY_TOKEN_FILE_ENV, env);
  if (!federationRuleId || !organizationId || !identityTokenFile)
    return void 0;
  return {
    organization_id: organizationId,
    workspace_id: getProviderEnvValue(ANTHROPIC_WORKSPACE_ID_ENV, env),
    authentication: {
      type: "oidc_federation",
      federation_rule_id: federationRuleId,
      service_account_id: getProviderEnvValue(ANTHROPIC_SERVICE_ACCOUNT_ID_ENV, env),
      identity_token: { source: "file", path: identityTokenFile }
    }
  };
}
var federationClient;
var ANTHROPIC_MESSAGE_EVENTS = /* @__PURE__ */ new Set([
  "message_start",
  "message_delta",
  "message_stop",
  "content_block_start",
  "content_block_delta",
  "content_block_stop"
]);
async function* iterateSseMessages(body, signal) {
  const reader = body.getReader();
  const sse = new SseDecoder();
  try {
    while (true) {
      if (signal?.aborted) {
        throw new Error("Request was aborted");
      }
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      yield* sse.push(value);
    }
    yield* sse.end();
  } finally {
    reader.releaseLock();
  }
}
async function* iterateAnthropicEvents(response, signal) {
  if (!response.body) {
    throw new Error("Attempted to iterate over an Anthropic response with no body");
  }
  let sawMessageStart = false;
  let sawMessageEnd = false;
  for await (const sse of iterateSseMessages(response.body, signal)) {
    if (sse.event === "error") {
      throw new Error(sse.data);
    }
    if (!ANTHROPIC_MESSAGE_EVENTS.has(sse.event ?? "")) {
      continue;
    }
    try {
      const event = parseJsonWithRepair(sse.data);
      if (event.type === "message_start") {
        sawMessageStart = true;
      } else if (event.type === "message_stop") {
        sawMessageEnd = true;
      }
      yield event;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not parse Anthropic SSE event ${sse.event}: ${message}; data=${sse.data}; raw=${sse.raw.join("\\n")}`);
    }
  }
  if (sawMessageStart && !sawMessageEnd) {
    throw new Error("Anthropic stream ended before message_stop");
  }
}
var stream = (model, context, options) => {
  const stream4 = new AssistantMessageEventStream();
  const compat = getAnthropicCompat(model);
  const normalizedContext = resolveTranscript(context, compat.supportsMidConvoSystemMessages);
  const currentTools = getCurrentTools(normalizedContext.messages);
  (async () => {
    const output = {
      role: "assistant",
      content: [],
      api: model.api,
      provider: model.provider,
      model: model.id,
      usage: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 0,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
      },
      stopReason: "pending",
      timestamp: Date.now()
    };
    try {
      let client;
      let isOAuth;
      let usageModel = model;
      let inputTransformations;
      const cacheRetention = resolveCacheRetention(options?.cacheRetention, options?.env);
      const cacheSessionId = cacheRetention === "none" ? void 0 : options?.sessionId;
      const threadSessionId = compat.supportsMessageThreads ? cacheSessionId : void 0;
      if (options?.client) {
        client = options.client;
        isOAuth = false;
      } else {
        const apiKey = options?.apiKey;
        const federation = getAnthropicFederation(model, apiKey, options?.headers, options?.env);
        if (!federation)
          assertRequestAuth(model.provider, apiKey, options?.headers);
        let copilotDynamicHeaders;
        if (model.provider === "github-copilot") {
          const hasImages = hasCopilotVisionInput(normalizedContext.messages);
          copilotDynamicHeaders = buildCopilotDynamicHeaders({
            messages: normalizedContext.messages,
            hasImages
          });
        }
        const created = createClient(model, apiKey, options?.headers, options?.fetch, copilotDynamicHeaders, cacheSessionId, federation, options?.identity);
        client = created.client;
        isOAuth = created.isOAuthToken;
      }
      const claudeCodeToolNames = isOAuth && options?.claudeCodeToolNames !== false;
      const requestOptions = {
        ...options?.signal ? { signal: options.signal } : {},
        ...options?.timeoutMs !== void 0 ? { timeout: options.timeoutMs } : {},
        maxRetries: 0
      };
      const send = (body) => retryProviderRequest(() => client.beta.messages.create(body, requestOptions).asResponse(), {
        maxRetries: options?.maxRetries,
        maxRetryDelayMs: options?.maxRetryDelayMs,
        signal: options?.signal,
        onErrorResponse: (errorResponse) => options?.onResponse?.(errorResponse, model)
      });
      let disablePreferredStrictTools = hasExceededStrictToolLimits(options?.sessionId);
      let response;
      let params;
      let thread;
      for (; ; ) {
        options?.signal?.throwIfAborted();
        const built = buildParams(model, normalizedContext, isOAuth, options, {
          disablePreferredStrictTools,
          messageThreads: threadSessionId !== void 0
        });
        if (built.providerThinkingLevel)
          output.providerThinkingLevel = built.providerThinkingLevel;
        params = built.params;
        const nextParams = await options?.onPayload?.(params, model);
        if (nextParams !== void 0) {
          params = { ...nextParams, stream: true };
        }
        const prepared = threadSessionId !== void 0 && options?.disableContinuation !== true ? prepareThreadRequest(model, threadSessionId, params) : void 0;
        try {
          const sent = prepared ? await sendThreadRequest(prepared, params, send, output, options?.signal) : { response: await send(params), thread: void 0 };
          response = sent.response;
          thread = sent.thread;
          break;
        } catch (error) {
          if (options?.signal?.aborted || disablePreferredStrictTools || !built.hasPreferredStrictTools || !(error instanceof Anthropic.APIError) || error.status !== 400 || error.type !== "invalid_request_error" || !isStrictToolLimitErrorMessage(error.message)) {
            throw error;
          }
          disablePreferredStrictTools = true;
          markStrictToolLimitsExceeded(options?.sessionId);
          appendAssistantMessageDiagnostic(output, {
            type: "anthropic_strict_tools_fallback",
            timestamp: Date.now(),
            error: { message: error.message },
            details: { reason: "strict_tool_limits_exceeded" }
          });
        }
      }
      await options?.onResponse?.({ status: response.status, headers: headersToRecord(response.headers) }, model);
      stream4.push({ type: "start", partial: output });
      const openBlocks = /* @__PURE__ */ new Map();
      const openBlock = (anthropicIndex) => {
        const open = openBlocks.get(anthropicIndex);
        return open === void 0 ? void 0 : { ...open, block: output.content[open.contentIndex] };
      };
      for await (const event of iterateAnthropicEvents(response, options?.signal)) {
        await options?.onProviderStreamEvent?.(event, model);
        if (event.type === "message_start") {
          output.responseId = event.message.id;
          const transformations = event.message.input_transformations;
          if (Array.isArray(transformations))
            inputTransformations = transformations;
          const responseModel = event.message.model;
          if (responseModel !== model.id)
            output.responseModel = responseModel;
          const fallbackCost = responseModel === model.id ? void 0 : model.compat?.allowedFallbackModels?.find((fallback) => fallback.provider === model.provider && fallback.model === responseModel)?.cost;
          usageModel = fallbackCost ? { ...model, id: responseModel, cost: fallbackCost } : model;
          output.usage.input = event.message.usage.input_tokens || 0;
          output.usage.output = event.message.usage.output_tokens || 0;
          output.usage.cacheRead = event.message.usage.cache_read_input_tokens || 0;
          output.usage.cacheWrite = event.message.usage.cache_creation_input_tokens || 0;
          output.usage.cacheWrite1h = event.message.usage.cache_creation?.ephemeral_1h_input_tokens || 0;
          output.usage.totalTokens = output.usage.input + output.usage.output + output.usage.cacheRead + output.usage.cacheWrite;
          calculateCost(usageModel, output.usage);
        } else if (event.type === "content_block_start") {
          if (event.content_block.type === "fallback") {
            if (output.content.length > 0) {
              throw new Error("Anthropic performed an unsupported mid-output model fallback");
            }
            continue;
          }
          if (event.content_block.type === "text") {
            output.content.push({ type: "text", text: event.content_block.text ?? "" });
            openBlocks.set(event.index, { contentIndex: output.content.length - 1 });
            stream4.push({ type: "text_start", contentIndex: output.content.length - 1, partial: output });
          } else if (event.content_block.type === "thinking") {
            output.content.push({
              type: "thinking",
              thinking: event.content_block.thinking ?? "",
              thinkingSignature: event.content_block.signature ?? ""
            });
            openBlocks.set(event.index, { contentIndex: output.content.length - 1 });
            stream4.push({ type: "thinking_start", contentIndex: output.content.length - 1, partial: output });
          } else if (event.content_block.type === "redacted_thinking") {
            output.content.push({
              type: "thinking",
              thinking: "[Reasoning redacted]",
              thinkingSignature: event.content_block.data,
              redacted: true
            });
            openBlocks.set(event.index, { contentIndex: output.content.length - 1 });
            stream4.push({ type: "thinking_start", contentIndex: output.content.length - 1, partial: output });
          } else if (event.content_block.type === "tool_use") {
            output.content.push({
              type: "toolCall",
              id: event.content_block.id,
              name: claudeCodeToolNames ? fromClaudeCodeName(event.content_block.name, currentTools) : event.content_block.name,
              arguments: event.content_block.input ?? {}
            });
            openBlocks.set(event.index, {
              contentIndex: output.content.length - 1,
              arguments: new ToolCallArgumentsStream()
            });
            stream4.push({ type: "toolcall_start", contentIndex: output.content.length - 1, partial: output });
          }
        } else if (event.type === "content_block_delta") {
          const open = openBlock(event.index);
          if (event.delta.type === "text_delta") {
            if (open?.block.type === "text") {
              open.block.text += event.delta.text;
              stream4.push({
                type: "text_delta",
                contentIndex: open.contentIndex,
                delta: event.delta.text,
                partial: output
              });
            }
          } else if (event.delta.type === "thinking_delta") {
            if (open?.block.type === "thinking") {
              open.block.thinking += event.delta.thinking;
              stream4.push({
                type: "thinking_delta",
                contentIndex: open.contentIndex,
                delta: event.delta.thinking,
                partial: output
              });
            }
          } else if (event.delta.type === "input_json_delta") {
            if (open?.block.type === "toolCall" && open.arguments !== void 0) {
              open.block.arguments = open.arguments.append(event.delta.partial_json);
              stream4.push({
                type: "toolcall_delta",
                contentIndex: open.contentIndex,
                delta: event.delta.partial_json,
                partial: output
              });
            }
          } else if (event.delta.type === "signature_delta") {
            if (open?.block.type === "thinking") {
              open.block.thinkingSignature = open.block.thinkingSignature || "";
              open.block.thinkingSignature += event.delta.signature;
            }
          }
        } else if (event.type === "content_block_stop") {
          const open = openBlock(event.index);
          openBlocks.delete(event.index);
          if (open) {
            const { block, contentIndex: index } = open;
            if (block.type === "text") {
              stream4.push({
                type: "text_end",
                contentIndex: index,
                content: block.text,
                partial: output
              });
            } else if (block.type === "thinking") {
              stream4.push({
                type: "thinking_end",
                contentIndex: index,
                content: block.thinking,
                partial: output
              });
            } else if (block.type === "toolCall" && open.arguments !== void 0) {
              Object.assign(block, open.arguments.finish());
              stream4.push({
                type: "toolcall_end",
                contentIndex: index,
                toolCall: block,
                partial: output
              });
            }
          }
        } else if (event.type === "message_delta") {
          const transformations = event.input_transformations;
          if (Array.isArray(transformations))
            inputTransformations = transformations;
          if (event.delta.stop_reason) {
            output.rawStopReason = event.delta.stop_reason;
            const stopReasonResult = mapStopReason2(event.delta.stop_reason, event.delta.stop_details);
            output.stopReason = stopReasonResult.stopReason;
            if (stopReasonResult.errorMessage) {
              output.errorMessage = stopReasonResult.errorMessage;
            }
          }
          if (event.usage) {
            if (event.usage.input_tokens != null) {
              output.usage.input = event.usage.input_tokens;
            }
            if (event.usage.output_tokens != null) {
              output.usage.output = event.usage.output_tokens;
            }
            if (event.usage.cache_read_input_tokens != null) {
              output.usage.cacheRead = event.usage.cache_read_input_tokens;
            }
            if (event.usage.cache_creation_input_tokens != null) {
              output.usage.cacheWrite = event.usage.cache_creation_input_tokens;
            }
            const cacheCreation = event.usage.cache_creation;
            if (cacheCreation?.ephemeral_1h_input_tokens != null) {
              output.usage.cacheWrite1h = cacheCreation.ephemeral_1h_input_tokens;
            }
            const thinkingTokens = event.usage.output_tokens_details?.thinking_tokens;
            if (thinkingTokens != null) {
              output.usage.reasoning = thinkingTokens;
            }
          }
          output.usage.totalTokens = output.usage.input + output.usage.output + output.usage.cacheRead + output.usage.cacheWrite;
          calculateCost(usageModel, output.usage);
          if (isOpenRouterModel(model) && event.usage) {
            applyOpenRouterReportedCost(output.usage, event.usage);
          }
        }
      }
      if (options?.signal?.aborted) {
        throw new Error("Request was aborted");
      }
      if (output.stopReason === "pending") {
        throw new Error("Anthropic stream ended without a stop reason");
      }
      if (output.stopReason === "aborted" || output.stopReason === "error") {
        throw new Error(output.errorMessage || "An unknown error occurred");
      }
      if (thread) {
        recordThreadReply(model, thread, params, output, claudeCodeToolNames, compat.allowEmptySignature);
      }
      if (inputTransformations && inputTransformations.length > 0) {
        appendAssistantMessageDiagnostic(output, {
          type: "anthropic_input_transformations",
          timestamp: Date.now(),
          details: {
            transformations: inputTransformations.map((transformation) => ({
              type: transformation.type ?? void 0,
              path: transformation.path ?? void 0,
              reason: transformation.reason ?? void 0
            }))
          }
        });
      }
      stream4.push({ type: "done", reason: output.stopReason, message: output });
      stream4.end();
    } catch (error) {
      output.stopReason = options?.signal?.aborted ? "aborted" : "error";
      output.errorMessage = error instanceof Error ? withCauseDetail2(error) : JSON.stringify(error);
      stream4.push({ type: "error", reason: output.stopReason, error: output });
      stream4.end();
    }
  })();
  return stream4;
};
function mapThinkingLevelToEffort(model, level) {
  const mapped = level ? model.thinkingLevelMap?.[level] : void 0;
  if (typeof mapped === "string")
    return mapped;
  switch (level) {
    case "minimal":
    case "low":
      return "low";
    case "medium":
      return "medium";
    case "high":
      return "high";
    default:
      return "high";
  }
}
var streamSimple = (model, context, options) => streamSimpleWith(model, context, {}, options);
function anthropicMessagesStreams(settings) {
  return {
    stream: (model, context, options) => stream(model, context, { ...settings, ...options }),
    streamSimple: (model, context, options) => streamSimpleWith(model, context, settings, options)
  };
}
function streamSimpleWith(model, context, settings, options) {
  if (!getAnthropicFederation(model, options?.apiKey, options?.headers, options?.env)) {
    assertRequestAuth(model.provider, options?.apiKey, options?.headers);
  }
  const base = {
    ...settings,
    ...buildBaseOptions(model, context, options, options?.apiKey),
    toolChoice: options?.toolChoice
  };
  if (!options?.reasoning) {
    return stream(model, context, {
      ...base,
      thinkingEnabled: false
    });
  }
  if (model.compat?.forceAdaptiveThinking === true) {
    const effort = mapThinkingLevelToEffort(model, options.reasoning);
    return stream(model, context, {
      ...base,
      thinkingEnabled: true,
      effort
    });
  }
  const adjusted = adjustMaxTokensForThinking(base.maxTokens, model.maxTokens, options.reasoning, options.thinkingBudgets);
  const maxTokens = clampMaxTokensToContext(model, context, adjusted.maxTokens);
  return stream(model, context, {
    ...base,
    maxTokens,
    thinkingEnabled: true,
    thinkingBudgetTokens: Math.min(adjusted.thinkingBudget, Math.max(0, maxTokens - 1024))
  });
}
function isOAuthToken(apiKey) {
  return apiKey.includes("sk-ant-oat");
}
function createClient(model, apiKey, optionsHeaders, fetch, dynamicHeaders, sessionId, federation, identity) {
  if (model.provider === "github-copilot") {
    const client2 = new PiAnthropic({
      apiKey: null,
      authToken: apiKey ?? null,
      baseURL: model.baseUrl,
      dangerouslyAllowBrowser: true,
      fetch,
      defaultHeaders: mergeHeaders(getIdentityHeaders(model, identity), {
        accept: "application/json",
        "anthropic-dangerous-direct-browser-access": "true"
      }, model.headers, dynamicHeaders, optionsHeaders)
    });
    return { client: client2, isOAuthToken: false };
  }
  if (apiKey && isOAuthToken(apiKey)) {
    const client2 = new PiAnthropic({
      apiKey: null,
      authToken: apiKey,
      baseURL: model.baseUrl,
      dangerouslyAllowBrowser: true,
      fetch,
      defaultHeaders: mergeHeaders({
        accept: "application/json",
        "anthropic-dangerous-direct-browser-access": "true",
        "user-agent": `claude-cli/${claudeCodeVersion}`,
        "x-app": "cli"
      }, model.headers, optionsHeaders)
    });
    return { client: client2, isOAuthToken: true };
  }
  const compat = getAnthropicCompat(model);
  const sessionAffinityHeaders = {};
  if (sessionId && compat.sendSessionAffinityHeaders) {
    const header = compat.sessionAffinityFormat === "openrouter" ? "x-session-id" : "x-session-affinity";
    sessionAffinityHeaders[header] = sessionId;
  }
  const defaultHeaders = mergeHeaders(getIdentityHeaders(model, identity), {
    accept: "application/json",
    "anthropic-dangerous-direct-browser-access": "true"
  }, sessionAffinityHeaders, model.headers, optionsHeaders);
  if (federation) {
    const key = JSON.stringify([model.baseUrl, federation]);
    if (federationClient?.key !== key || federationClient.fetch !== fetch) {
      const client2 = new PiAnthropic({
        apiKey: null,
        authToken: null,
        config: federation,
        baseURL: model.baseUrl,
        dangerouslyAllowBrowser: true,
        fetch
      });
      federationClient = { key, fetch, client: client2 };
    }
    return { client: federationClient.client.withOptions({ defaultHeaders }), isOAuthToken: false };
  }
  const client = new PiAnthropic({
    apiKey: apiKey ?? null,
    authToken: null,
    baseURL: model.baseUrl,
    dangerouslyAllowBrowser: true,
    fetch,
    defaultHeaders
  });
  return { client, isOAuthToken: false };
}
function getBetaFeatures(model, context, options, { isOAuthToken: isOAuthToken2, nativeToolChanges, messageThreads }) {
  let configuredFeatures;
  for (const headers of [model.headers, options?.headers]) {
    for (const [name2, value] of Object.entries(headers ?? {})) {
      if (name2.toLowerCase() === "anthropic-beta")
        configuredFeatures = value;
    }
  }
  if (configuredFeatures === null)
    return [];
  if (configuredFeatures !== void 0) {
    return [
      ...new Set(configuredFeatures.split(",").map((feature) => feature.trim()).filter((feature) => feature.length > 0))
    ];
  }
  const features = [];
  if (isOAuthToken2)
    features.push("claude-code-20250219", "oauth-2025-04-20");
  if (shouldUseFineGrainedToolStreamingBeta(model, context))
    features.push(FINE_GRAINED_TOOL_STREAMING_BETA);
  if (model.reasoning && options?.thinkingEnabled === true && (options.interleavedThinking ?? true) && model.compat?.forceAdaptiveThinking !== true) {
    features.push(INTERLEAVED_THINKING_BETA);
  }
  if (shouldUseServerSideFallbackBeta(model))
    features.push(SERVER_SIDE_FALLBACK_BETA);
  if (model.compat?.supportsMidConvoEffort === true) {
    features.push(MID_CONVERSATION_OUTPUT_CONFIG_BETA, THINKING_BINDING_CONTROLS_BETA);
  }
  if (nativeToolChanges)
    features.push(INLINE_TOOLS_BETA);
  if (messageThreads)
    features.push(MESSAGE_THREADS_BETA);
  return [...new Set(features)];
}
function buildParams(model, context, isOAuthToken2, options, flags) {
  const { cacheControl } = getCacheControl(model, options?.cacheRetention, options?.env);
  const compat = getAnthropicCompat(model);
  const claudeCodeToolNames = isOAuthToken2 && options?.claudeCodeToolNames !== false;
  const initialSystemMessage = getInitialSystemMessage(context.messages);
  const initialSystemText = initialSystemMessage ? getSystemMessageText(initialSystemMessage) : "";
  const transformedMessages = transformMessages(context.messages, model, normalizeToolCallId);
  const conversationMessages = initialSystemMessage ? transformedMessages.slice(1) : transformedMessages;
  let hasPreferredStrictTools = false;
  const convertToolDefinitions = (tools, toolCacheControl2) => {
    const definitions = convertTools(tools, claudeCodeToolNames, compat.supportsEagerToolInputStreaming, compat.supportsStrictTools, toolCacheControl2, flags.disablePreferredStrictTools);
    if (definitions.some((definition, index) => definition.strict === true && prefersJsonSchemaStrictSampling(tools[index]))) {
      hasPreferredStrictTools = true;
    }
    return definitions;
  };
  const initialTools = initialSystemMessage?.toolsAdded ?? [];
  const nativeToolChanges = compat.supportsMidConvoSystemMessages && compat.supportsMidConvoToolChanges && initialTools.length > 0;
  const thinkingDisabled = model.reasoning && options?.thinkingEnabled === false && model.thinkingLevelMap?.off !== null;
  const effortMessages = model.compat?.supportsMidConvoEffort === true && !thinkingDisabled;
  const converted = convertMessages(conversationMessages, claudeCodeToolNames, cacheControl, compat.allowEmptySignature, effortMessages ? model.provider : void 0, nativeToolChanges ? convertToolDefinitions : void 0);
  const activeEffort = options?.effort ?? "high";
  const betaFeatures = getBetaFeatures(model, context, options, {
    isOAuthToken: isOAuthToken2,
    nativeToolChanges,
    messageThreads: flags.messageThreads
  });
  const params = {
    model: model.id,
    messages: effortMessages ? insertThinkingLevelMessages(converted, activeEffort) : converted.messages,
    max_tokens: options?.maxTokens ?? model.maxTokens,
    stream: true,
    ...betaFeatures.length > 0 ? { betas: betaFeatures } : {}
  };
  if (isOAuthToken2) {
    params.system = [
      {
        type: "text",
        text: "You are Claude Code, Anthropic's official CLI for Claude.",
        ...cacheControl ? { cache_control: cacheControl } : {}
      }
    ];
    if (initialSystemText) {
      params.system.push({
        type: "text",
        text: sanitizeSurrogates(initialSystemText),
        ...cacheControl ? { cache_control: cacheControl } : {}
      });
    }
  } else if (initialSystemText) {
    params.system = [
      {
        type: "text",
        text: sanitizeSurrogates(initialSystemText),
        ...cacheControl ? { cache_control: cacheControl } : {}
      }
    ];
  }
  if (options?.temperature !== void 0 && !options?.thinkingEnabled && model.compat?.supportsMidConvoEffort !== true && compat.supportsTemperature) {
    params.temperature = options.temperature;
  }
  const toolCacheControl = compat.supportsCacheControlOnTools ? cacheControl : void 0;
  if (nativeToolChanges) {
    params.tools = [...convertToolDefinitions(initialTools, toolCacheControl), DEFERRED_TOOL_PLACEHOLDER];
  } else {
    const tools = getCurrentTools(context.messages);
    if (tools.length > 0) {
      params.tools = convertToolDefinitions(tools, toolCacheControl);
    }
  }
  if (thinkingDisabled) {
    params.thinking = { type: "disabled" };
  } else if (effortMessages) {
    params.thinking = {
      type: "adaptive",
      display: options?.thinkingDisplay ?? "summarized",
      block_binding: { prefix_mismatch_behavior: "drop_block" }
    };
    params.output_config = { effort: "low" };
  } else if (model.reasoning && options?.thinkingEnabled) {
    const display = options.thinkingDisplay ?? "summarized";
    if (model.compat?.forceAdaptiveThinking === true) {
      params.thinking = { type: "adaptive", display };
      if (options.effort) {
        params.output_config = { effort: options.effort };
      }
    } else {
      params.thinking = {
        type: "enabled",
        budget_tokens: options.thinkingBudgetTokens || 1024,
        display
      };
    }
  }
  if (options?.metadata) {
    const userId = options.metadata.user_id;
    if (typeof userId === "string") {
      params.metadata = { user_id: userId };
    }
  }
  if (options?.toolChoice) {
    if (typeof options.toolChoice === "string") {
      params.tool_choice = { type: options.toolChoice };
    } else {
      params.tool_choice = options.toolChoice;
    }
  }
  const allowedFallbackModels = model.compat?.allowedFallbackModels;
  if (allowedFallbackModels && allowedFallbackModels.length > 0) {
    params.fallbacks = allowedFallbackModels.map((fallback) => ({ model: fallback.model }));
  }
  return { params, hasPreferredStrictTools, providerThinkingLevel: effortMessages ? activeEffort : void 0 };
}
function normalizeToolCallId(id) {
  return id.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
}
function convertToolResult(msg, content = msg.content) {
  return {
    type: "tool_result",
    tool_use_id: msg.toolCallId,
    content: convertContentBlocks(content),
    is_error: msg.isError
  };
}
function convertMessages(transformedMessages, claudeCodeToolNames, cacheControl, allowEmptySignature = false, managedProvider, convertToolDefinitions) {
  const params = [];
  const assistantLevels = /* @__PURE__ */ new Map();
  const pendingSystemMessages = [];
  const flushPendingSystemMessages = () => {
    params.push(...pendingSystemMessages);
    pendingSystemMessages.length = 0;
  };
  for (let i = 0; i < transformedMessages.length; i++) {
    const msg = transformedMessages[i];
    if (msg.role === "system") {
      const text = renderSystemMessageUpdate(msg);
      const blocks = [];
      if (text.length > 0)
        blocks.push({ type: "text", text: sanitizeSurrogates(text) });
      if (convertToolDefinitions) {
        const added = msg.toolsAdded ?? [];
        const redefined = new Set(added.map((tool) => tool.name));
        for (const tool of msg.toolsRemoved ?? []) {
          if (redefined.has(tool.name))
            continue;
          blocks.push({
            type: "tool_removal",
            tool: {
              type: "tool_reference",
              name: claudeCodeToolNames ? toClaudeCodeName(tool.name) : tool.name
            }
          });
        }
        for (const definition of convertToolDefinitions(added)) {
          blocks.push({ type: "tool_addition", tool: { type: "tool_definition", definition } });
        }
      }
      if (blocks.length > 0)
        pendingSystemMessages.push({ role: "system", content: blocks });
    } else if (msg.role === "user") {
      if (typeof msg.content === "string") {
        if (msg.content.trim().length > 0) {
          params.push({
            role: "user",
            content: sanitizeSurrogates(msg.content)
          });
        }
      } else {
        const blocks = msg.content.map((item) => {
          if (item.type === "text") {
            return {
              type: "text",
              text: sanitizeSurrogates(item.text)
            };
          } else {
            return convertImageBlock(item);
          }
        });
        const filteredBlocks = blocks.filter((b) => {
          if (b.type === "text") {
            return b.text.trim().length > 0;
          }
          return true;
        });
        if (filteredBlocks.length === 0)
          continue;
        params.push({
          role: "user",
          content: filteredBlocks
        });
      }
    } else if (msg.role === "assistant") {
      const blocks = [];
      for (const block of msg.content) {
        if (block.type === "text") {
          if (block.text.trim().length === 0)
            continue;
          blocks.push({
            type: "text",
            text: sanitizeSurrogates(block.text)
          });
        } else if (block.type === "thinking") {
          if (block.redacted) {
            blocks.push({
              type: "redacted_thinking",
              data: block.thinkingSignature
            });
            continue;
          }
          const thinkingSignature = block.thinkingSignature;
          const hasThinkingSignature = !!thinkingSignature && thinkingSignature.trim().length > 0;
          if (block.thinking.trim().length === 0 && !hasThinkingSignature)
            continue;
          if (!hasThinkingSignature) {
            blocks.push(allowEmptySignature ? {
              type: "thinking",
              thinking: sanitizeSurrogates(block.thinking),
              signature: ""
            } : {
              type: "text",
              text: sanitizeSurrogates(block.thinking)
            });
          } else {
            blocks.push({
              type: "thinking",
              thinking: sanitizeSurrogates(block.thinking),
              signature: thinkingSignature
            });
          }
        } else if (block.type === "toolCall") {
          blocks.push({
            type: "tool_use",
            id: block.id,
            name: claudeCodeToolNames ? toClaudeCodeName(block.name) : block.name,
            input: block.arguments ?? {}
          });
        }
      }
      if (blocks.length === 0)
        continue;
      flushPendingSystemMessages();
      const messageIndex = params.length;
      params.push({
        role: "assistant",
        content: blocks
      });
      if (managedProvider !== void 0 && msg.api === "anthropic-messages" && msg.provider === managedProvider && isAnthropicEffort(msg.providerThinkingLevel)) {
        assistantLevels.set(messageIndex, msg.providerThinkingLevel);
      }
    } else if (msg.role === "toolResult") {
      const toolResults = [];
      const errorImages = [];
      let j = i;
      while (j < transformedMessages.length && transformedMessages[j].role === "toolResult") {
        const toolMsg = transformedMessages[j];
        const split = splitErrorToolResultImages(toolMsg);
        toolResults.push(convertToolResult(toolMsg, split?.content));
        if (split) {
          errorImages.push({ type: "text", text: split.caption }, ...split.images.map(convertImageBlock));
        }
        j++;
      }
      i = j - 1;
      params.push({
        role: "user",
        content: [...toolResults, ...errorImages]
      });
    }
  }
  flushPendingSystemMessages();
  if (cacheControl && params.length > 0) {
    const lastMessage = params[params.length - 1];
    if (lastMessage.role === "user" || lastMessage.role === "system") {
      if (Array.isArray(lastMessage.content)) {
        const lastBlock = lastMessage.content[lastMessage.content.length - 1];
        if (lastBlock && (lastBlock.type === "text" || lastBlock.type === "image" || lastBlock.type === "tool_result" || lastBlock.type === "tool_addition" || lastBlock.type === "tool_removal")) {
          lastBlock.cache_control = cacheControl;
        }
      } else if (typeof lastMessage.content === "string") {
        lastMessage.content = [
          {
            type: "text",
            text: lastMessage.content,
            cache_control: cacheControl
          }
        ];
      }
    }
  }
  return { messages: params, assistantLevels };
}
function isAnthropicEffort(value) {
  return value === "low" || value === "medium" || value === "high" || value === "xhigh" || value === "max";
}
function insertThinkingLevelMessages(converted, activeEffort) {
  const messages = [];
  for (let index = 0; index < converted.messages.length; index++) {
    const historicalEffort = converted.assistantLevels.get(index);
    if (historicalEffort !== void 0) {
      messages.push({ role: "system", content: [], output_config: { effort: historicalEffort } });
    }
    messages.push(converted.messages[index]);
  }
  messages.push({ role: "system", content: [], output_config: { effort: activeEffort } });
  return messages;
}
function shouldUseFineGrainedToolStreamingBeta(model, context) {
  return getCurrentTools(context.messages).length > 0 && !getAnthropicCompat(model).supportsEagerToolInputStreaming;
}
var ANTHROPIC_STRICT_UNSUPPORTED_KEYWORDS = /* @__PURE__ */ new Set([
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "maxItems",
  "uniqueItems",
  "minContains",
  "maxContains",
  "minProperties",
  "maxProperties"
]);
var ANTHROPIC_STRICT_STRING_FORMATS = /* @__PURE__ */ new Set([
  "date-time",
  "time",
  "date",
  "duration",
  "email",
  "hostname",
  "uri",
  "ipv4",
  "ipv6",
  "uuid"
]);
var isAnthropicStrictUnsupportedKeyword = (key, value) => {
  if (ANTHROPIC_STRICT_UNSUPPORTED_KEYWORDS.has(key))
    return true;
  if (key === "minItems")
    return value !== 0 && value !== 1;
  if (key === "format")
    return typeof value !== "string" || !ANTHROPIC_STRICT_STRING_FORMATS.has(value);
  return false;
};
function convertTools(tools, claudeCodeToolNames, supportsEagerToolInputStreaming, supportsStrictTools, cacheControl, disablePreferredStrictTools = false) {
  if (!tools)
    return [];
  return tools.map((tool, index) => {
    const strict = disablePreferredStrictTools && prefersJsonSchemaStrictSampling(tool) ? void 0 : resolveJsonSchemaStrictSampling(tool, supportsStrictTools, isAnthropicStrictUnsupportedKeyword);
    const parameters = getJsonSchemaToolParameters(tool, strict);
    const schema = parameters;
    const legacyInputSchema = {
      type: "object",
      properties: schema.properties ?? {},
      required: schema.required ?? [],
      ...schema.additionalProperties === void 0 ? {} : { additionalProperties: schema.additionalProperties },
      ...schema.$schema === void 0 ? {} : { $schema: schema.$schema },
      ...schema.$defs === void 0 ? {} : { $defs: schema.$defs },
      ...schema.definitions === void 0 ? {} : { definitions: schema.definitions }
    };
    const inputSchema = strict === true ? {
      ...parameters,
      ...legacyInputSchema
    } : legacyInputSchema;
    return {
      name: claudeCodeToolNames ? toClaudeCodeName(tool.name) : tool.name,
      description: tool.description,
      ...supportsEagerToolInputStreaming ? { eager_input_streaming: true } : {},
      ...strict === true ? { strict: true } : {},
      input_schema: inputSchema,
      ...cacheControl && index === tools.length - 1 ? { cache_control: cacheControl } : {}
    };
  });
}
function mapStopReason2(reason, stopDetails) {
  switch (reason) {
    case "end_turn":
      return { stopReason: "stop" };
    case "max_tokens":
      return { stopReason: "length" };
    case "tool_use":
      return { stopReason: "toolUse" };
    case "refusal":
      return {
        stopReason: "error",
        errorMessage: stopDetails?.explanation || `The model refused to complete the request`
      };
    case "pause_turn":
      return { stopReason: "stop" };
    case "stop_sequence":
      return { stopReason: "stop" };
    // We don't supply stop sequences, so this should never happen
    case "sensitive":
      return { stopReason: "error", errorMessage: "Provider stopped with: sensitive" };
    default:
      throw new Error(`Unhandled stop reason: ${reason}`);
  }
}

// node_modules/openkodo-pi-ai/dist/api/openai-completions.js
var openai_completions_exports = {};
__export(openai_completions_exports, {
  convertMessages: () => convertMessages2,
  stream: () => stream2,
  streamSimple: () => streamSimple2
});
import OpenAI from "openai";

// node_modules/openkodo-pi-ai/dist/utils/openrouter-finish-reason.js
function readOpenRouterNativeFinishReason(choice) {
  const native = choice.native_finish_reason;
  return typeof native === "string" && native.length > 0 ? native : void 0;
}
function applyOpenRouterNativeFinishReason(message, finishReason, nativeReason) {
  if (nativeReason === finishReason)
    return;
  message.rawStopReason = `${finishReason}.${nativeReason}`;
  if (message.stopReason === "error" && message.errorMessage) {
    message.errorMessage += ` (native_finish_reason: ${nativeReason})`;
  }
}
function flagOpenRouterEmptyStop(message, nativeReason) {
  if (message.stopReason !== "stop" || nativeReason.toLowerCase() !== "malformed_response")
    return;
  const hasVisibleOutput = message.content.some((block) => block.type === "toolCall" || block.type === "text" && block.text.trim().length > 0);
  if (hasVisibleOutput)
    return;
  message.stopReason = "error";
  message.errorMessage = `OpenRouter returned an empty response (native_finish_reason: ${nativeReason})`;
}

// node_modules/openkodo-pi-ai/dist/api/openai-completions-reasoning.js
var OPENAI_COMPLETIONS_REASONING_FIELDS = ["reasoning_content", "reasoning", "reasoning_text"];
function decodeThinkingSignature(signature) {
  if (!signature)
    return void 0;
  if (isOpenAICompletionsReasoningField(signature))
    return { kind: "field", field: signature };
  switch (signature[0]) {
    case "[":
      return decodeDetailsSignature(signature);
    case "{":
      return decodeOpaqueSignature(signature);
    default:
      return void 0;
  }
}
function encodeThinkingSignature(signature) {
  switch (signature.kind) {
    case "field":
      return signature.field;
    case "details":
      return JSON.stringify(signature.details);
    case "opaque":
      return JSON.stringify({ field: signature.field, reasoning_opaque: signature.opaque });
  }
}
function isOpenAICompletionsReasoningField(field) {
  return OPENAI_COMPLETIONS_REASONING_FIELDS.includes(field);
}
function decodeDetailsSignature(signature) {
  const parsed = parseJson(signature);
  return Array.isArray(parsed) && parsed.length > 0 && parsed.every(isOpenAIReasoningDetail) ? { kind: "details", details: parsed } : void 0;
}
function decodeOpaqueSignature(signature) {
  const parsed = parseJson(signature);
  if (!isJsonObject(parsed))
    return void 0;
  const { field, reasoning_opaque: opaque } = parsed;
  if (typeof opaque !== "string" || opaque.length === 0)
    return void 0;
  if (field === void 0)
    return { kind: "opaque", opaque };
  return typeof field === "string" && isOpenAICompletionsReasoningField(field) ? { kind: "opaque", field, opaque } : void 0;
}
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return void 0;
  }
}
function isJsonObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isOpenAIReasoningDetail(detail) {
  if (!isJsonObject(detail) || !hasValidCommonReasoningDetailFields(detail)) {
    return false;
  }
  switch (detail.type) {
    case "reasoning.summary":
      return typeof detail.summary === "string";
    case "reasoning.encrypted":
      return typeof detail.data === "string";
    case "reasoning.text":
      return typeof detail.text === "string" && (detail.signature === void 0 || detail.signature === null || typeof detail.signature === "string");
    default:
      return false;
  }
}
function parseOpenAIReasoningDetail(detail) {
  if (isOpenAIReasoningDetail(detail))
    return detail;
  if (isJsonObject(detail) && hasValidCommonReasoningDetailFields(detail) && detail.type === "reasoning.text" && (detail.text === void 0 || detail.text === null) && typeof detail.signature === "string" && detail.signature.length > 0) {
    return { ...detail, text: "" };
  }
  return void 0;
}
function hasValidCommonReasoningDetailFields(candidate) {
  return (candidate.id === void 0 || candidate.id === null || typeof candidate.id === "string") && (candidate.format === void 0 || typeof candidate.format === "string") && (candidate.index === void 0 || typeof candidate.index === "number");
}
function appendOpenAIReasoningDetail(details, detail) {
  const lastDetail = details[details.length - 1];
  const sameIndex = lastDetail !== void 0 && (detail.index === void 0 || lastDetail.index === void 0 || detail.index === lastDetail.index);
  if (sameIndex && detail.type === "reasoning.text" && lastDetail.type === "reasoning.text") {
    lastDetail.text += detail.text;
    if (detail.signature)
      lastDetail.signature ||= detail.signature;
    fillMissingCommonReasoningDetailFields(lastDetail, detail);
    return;
  }
  if (sameIndex && detail.type === "reasoning.summary" && lastDetail.type === "reasoning.summary") {
    lastDetail.summary += detail.summary;
    fillMissingCommonReasoningDetailFields(lastDetail, detail);
    return;
  }
  details.push({ ...detail });
}
function fillMissingCommonReasoningDetailFields(target, source) {
  target.id ??= source.id;
  target.format ||= source.format;
  target.index ??= source.index;
}
function decodeLegacyToolCallReasoningDetail(thoughtSignature) {
  if (!thoughtSignature?.startsWith("{"))
    return void 0;
  const parsed = parseJson(thoughtSignature);
  return isOpenAIReasoningDetail(parsed) && parsed.type === "reasoning.encrypted" && typeof parsed.id === "string" && parsed.id.length > 0 && parsed.data.length > 0 ? parsed : void 0;
}

// node_modules/openkodo-pi-ai/dist/api/openai-prompt-cache.js
var OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH = 64;
function clampOpenAIPromptCacheKey(key) {
  if (key === void 0)
    return void 0;
  const chars = Array.from(key);
  if (chars.length <= OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH)
    return key;
  return chars.slice(0, OPENAI_PROMPT_CACHE_KEY_MAX_LENGTH).join("");
}

// node_modules/openkodo-pi-ai/dist/api/openai-completions.js
function hasHeader2(headers, name2) {
  if (!headers)
    return false;
  const expected = name2.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === expected && value !== null && value.trim().length > 0)
      return true;
  }
  return false;
}
function getClientApiKey(provider, apiKey, headers) {
  if (apiKey)
    return apiKey;
  if (hasHeader2(headers, "authorization") || hasHeader2(headers, "cf-aig-authorization"))
    return "unused";
  throw new Error(`No API key for provider: ${provider}`);
}
function hasToolHistory(messages) {
  for (const msg of messages) {
    if (msg.role === "toolResult") {
      return true;
    }
    if (msg.role === "assistant") {
      if (msg.content.some((block) => block.type === "toolCall")) {
        return true;
      }
    }
  }
  return false;
}
function isTextContentBlock(block) {
  return block.type === "text";
}
function isThinkingContentBlock(block) {
  return block.type === "thinking";
}
function isToolCallBlock(block) {
  return block.type === "toolCall";
}
function isImageContentBlock(block) {
  return block.type === "image";
}
function resolveCacheRetention2(cacheRetention, env) {
  if (cacheRetention) {
    return cacheRetention;
  }
  if (getProviderEnvValue("PI_CACHE_RETENTION", env) === "long") {
    return "long";
  }
  return "short";
}
var stream2 = (model, context, options) => {
  const stream4 = new AssistantMessageEventStream();
  const normalizedContext = resolveTranscript(context, getCompat(model).supportsMidConvoSystemMessages);
  (async () => {
    const output = {
      role: "assistant",
      content: [],
      api: model.api,
      provider: model.provider,
      model: model.id,
      usage: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 0,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
      },
      stopReason: "pending",
      timestamp: Date.now()
    };
    let streamedReasoningDetails;
    let streamedReasoningField;
    let streamedReasoningOpaque;
    const applyStreamedReplayData = (block) => {
      if (streamedReasoningDetails !== void 0) {
        block.thinkingSignature = encodeThinkingSignature({ kind: "details", details: streamedReasoningDetails });
      } else if (streamedReasoningOpaque !== void 0) {
        block.thinkingSignature = encodeThinkingSignature({
          kind: "opaque",
          field: streamedReasoningField,
          opaque: streamedReasoningOpaque
        });
      }
    };
    try {
      const apiKey = getClientApiKey(model.provider, options?.apiKey, options?.headers);
      const compat = getCompat(model);
      const grammarToolInputProperties = createGrammarToolInputProperties(getDeclaredTools(normalizedContext.messages), compat.supportsOpenAIGrammarTools);
      const cacheRetention = resolveCacheRetention2(options?.cacheRetention, options?.env);
      const cacheSessionId = cacheRetention === "none" ? void 0 : options?.sessionId;
      const client = createClient2(model, normalizedContext, apiKey, options?.headers, options?.identity, options?.fetch, cacheSessionId, compat);
      let params = buildParams2(model, normalizedContext, options, compat, cacheRetention, grammarToolInputProperties);
      const nextParams = await options?.onPayload?.(params, model);
      if (nextParams !== void 0) {
        params = nextParams;
      }
      const requestOptions = {
        ...options?.signal ? { signal: options.signal } : {},
        ...options?.timeoutMs !== void 0 ? { timeout: options.timeoutMs } : {},
        maxRetries: 0
      };
      const { data: openaiStream, response } = await retryProviderRequest(() => client.chat.completions.create(params, requestOptions).withResponse(), {
        maxRetries: options?.maxRetries,
        maxRetryDelayMs: options?.maxRetryDelayMs,
        signal: options?.signal,
        onErrorResponse: (errorResponse) => options?.onResponse?.(errorResponse, model)
      });
      await options?.onResponse?.({ status: response.status, headers: headersToRecord(response.headers) }, model);
      stream4.push({ type: "start", partial: output });
      let textBlock = null;
      let thinkingBlock = null;
      let hasFinishReason = false;
      const isOpenRouter2 = isOpenRouterModel(model);
      let nativeFinishReason;
      const toolCallBlocksByIndex = /* @__PURE__ */ new Map();
      const toolCallBlocksById = /* @__PURE__ */ new Map();
      const toolCallStates = /* @__PURE__ */ new Map();
      const blocks = output.content;
      const getContentIndex = (block) => blocks.indexOf(block);
      const customInput2 = (property) => ({
        kind: "custom",
        property,
        buffer: { input: "", started: false, closed: false }
      });
      const finishBlock = (block) => {
        const contentIndex = getContentIndex(block);
        if (contentIndex === -1) {
          return;
        }
        if (block.type === "text") {
          stream4.push({
            type: "text_end",
            contentIndex,
            content: block.text,
            partial: output
          });
        } else if (block.type === "thinking") {
          applyStreamedReplayData(block);
          stream4.push({
            type: "thinking_end",
            contentIndex,
            content: block.thinking,
            partial: output
          });
        } else if (block.type === "toolCall") {
          const input = toolCallStates.get(block).input;
          toolCallStates.delete(block);
          if (input.kind === "custom") {
            const delta = closeGrammarToolInputJson(input.buffer, input.property, void 0);
            if (delta !== void 0) {
              stream4.push({
                type: "toolcall_delta",
                contentIndex,
                delta,
                partial: output
              });
            }
          } else {
            Object.assign(block, input.arguments.finish());
          }
          stream4.push({
            type: "toolcall_end",
            contentIndex,
            toolCall: block,
            partial: output
          });
        }
      };
      const ensureTextBlock = () => {
        if (!textBlock) {
          textBlock = { type: "text", text: "" };
          blocks.push(textBlock);
          stream4.push({ type: "text_start", contentIndex: getContentIndex(textBlock), partial: output });
        }
        return textBlock;
      };
      const ensureThinkingBlock = (thinkingSignature) => {
        if (!thinkingBlock) {
          thinkingBlock = {
            type: "thinking",
            thinking: "",
            thinkingSignature
          };
          blocks.push(thinkingBlock);
          stream4.push({ type: "thinking_start", contentIndex: getContentIndex(thinkingBlock), partial: output });
        }
        return thinkingBlock;
      };
      const ensureToolCallBlock = (toolCall) => {
        const streamIndex = typeof toolCall.index === "number" ? toolCall.index : void 0;
        const name2 = toolCall.function?.name ?? toolCall.custom?.name ?? "";
        let block = streamIndex !== void 0 ? toolCallBlocksByIndex.get(streamIndex) : void 0;
        if (!block && toolCall.id) {
          block = toolCallBlocksById.get(toolCall.id);
        }
        if (!block) {
          const customInputProperty = toolCall.custom && !toolCall.function ? grammarToolInputProperties.get(name2) ?? "input" : void 0;
          block = {
            type: "toolCall",
            id: toolCall.id || "",
            name: name2,
            arguments: customInputProperty !== void 0 ? { [customInputProperty]: "" } : {}
          };
          toolCallStates.set(block, {
            streamIndex,
            input: customInputProperty !== void 0 ? customInput2(customInputProperty) : { kind: "json", arguments: new ToolCallArgumentsStream() }
          });
          if (streamIndex !== void 0) {
            toolCallBlocksByIndex.set(streamIndex, block);
          }
          if (toolCall.id) {
            toolCallBlocksById.set(toolCall.id, block);
          }
          blocks.push(block);
          stream4.push({
            type: "toolcall_start",
            contentIndex: getContentIndex(block),
            partial: output
          });
        }
        const state = toolCallStates.get(block);
        if (streamIndex !== void 0 && state.streamIndex === void 0) {
          state.streamIndex = streamIndex;
          toolCallBlocksByIndex.set(streamIndex, block);
        }
        if (toolCall.id) {
          toolCallBlocksById.set(toolCall.id, block);
        }
        if (!block.name && name2) {
          block.name = name2;
        }
        if (toolCall.custom && !toolCall.function && state.input.kind !== "custom") {
          const customInputProperty = grammarToolInputProperties.get(block.name) ?? "input";
          block.arguments = { [customInputProperty]: "" };
          state.input = customInput2(customInputProperty);
        }
        return { block, state };
      };
      for await (const chunk of openaiStream) {
        await options?.onProviderStreamEvent?.(chunk, model);
        if (!chunk || typeof chunk !== "object")
          continue;
        output.responseId ||= chunk.id;
        if (typeof chunk.model === "string" && chunk.model.length > 0 && chunk.model !== model.id) {
          output.responseModel ||= chunk.model;
        }
        if (chunk.usage) {
          output.usage = parseChunkUsage(chunk.usage, model);
        }
        const choice = Array.isArray(chunk.choices) ? chunk.choices[0] : void 0;
        if (!choice)
          continue;
        if (!chunk.usage && choice.usage) {
          output.usage = parseChunkUsage(choice.usage, model);
        }
        if (isOpenRouter2) {
          nativeFinishReason = readOpenRouterNativeFinishReason(choice) ?? nativeFinishReason;
        }
        if (choice.finish_reason) {
          output.rawStopReason = choice.finish_reason;
          const finishReasonResult = mapStopReason3(choice.finish_reason);
          output.stopReason = finishReasonResult.stopReason;
          if (finishReasonResult.errorMessage) {
            output.errorMessage = finishReasonResult.errorMessage;
          }
          if (nativeFinishReason) {
            applyOpenRouterNativeFinishReason(output, choice.finish_reason, nativeFinishReason);
          }
          hasFinishReason = true;
        }
        if (choice.delta) {
          const deltaFields = choice.delta;
          let foundReasoningField = null;
          for (const field of OPENAI_COMPLETIONS_REASONING_FIELDS) {
            const value = deltaFields[field];
            if (typeof value === "string" && value.length > 0) {
              foundReasoningField = field;
              break;
            }
          }
          if (foundReasoningField) {
            const delta = deltaFields[foundReasoningField];
            if (typeof delta === "string" && delta.length > 0) {
              const thinkingSignature = model.provider === "opencode-go" && foundReasoningField === "reasoning" ? "reasoning_content" : foundReasoningField;
              streamedReasoningField = thinkingSignature;
              const block = ensureThinkingBlock(thinkingSignature);
              block.thinking += delta;
              stream4.push({
                type: "thinking_delta",
                contentIndex: getContentIndex(block),
                delta,
                partial: output
              });
            }
          }
          const reasoningOpaque = deltaFields.reasoning_opaque;
          if (typeof reasoningOpaque === "string" && reasoningOpaque.length > 0) {
            ensureThinkingBlock("");
            streamedReasoningOpaque = reasoningOpaque;
          }
          const reasoningDetails = choice.delta.reasoning_details;
          if (Array.isArray(reasoningDetails)) {
            for (const rawDetail of reasoningDetails) {
              const detail = parseOpenAIReasoningDetail(rawDetail);
              if (!detail)
                continue;
              ensureThinkingBlock("");
              streamedReasoningDetails ??= [];
              appendOpenAIReasoningDetail(streamedReasoningDetails, detail);
            }
          }
          if (choice.delta.content !== null && choice.delta.content !== void 0 && choice.delta.content.length > 0) {
            const block = ensureTextBlock();
            block.text += choice.delta.content;
            stream4.push({
              type: "text_delta",
              contentIndex: getContentIndex(block),
              delta: choice.delta.content,
              partial: output
            });
          }
          if (choice?.delta?.tool_calls) {
            for (const toolCall of choice.delta.tool_calls) {
              const { block, state } = ensureToolCallBlock(toolCall);
              if (!block.id && toolCall.id) {
                block.id = toolCall.id;
                toolCallBlocksById.set(toolCall.id, block);
              }
              const name2 = toolCall.function?.name ?? toolCall.custom?.name;
              if (!block.name && name2) {
                block.name = name2;
              }
              let delta = "";
              const input = state.input;
              if (toolCall.function?.arguments && input.kind === "json") {
                delta = toolCall.function.arguments;
                block.arguments = input.arguments.append(delta);
              } else if (toolCall.custom?.input && input.kind === "custom") {
                delta = appendGrammarToolInputJsonDelta(input.buffer, input.property, toolCall.custom.input) ?? "";
                block.arguments = { [input.property]: input.buffer.input };
              }
              stream4.push({
                type: "toolcall_delta",
                contentIndex: getContentIndex(block),
                delta,
                partial: output
              });
            }
          }
        }
      }
      for (const block of blocks) {
        finishBlock(block);
      }
      if (options?.signal?.aborted) {
        throw new Error("Request was aborted");
      }
      if (output.stopReason === "aborted") {
        throw new Error("Request was aborted");
      }
      if (!hasFinishReason && !compat.supportsFinishReason) {
        output.stopReason = output.content.some((block) => block.type === "toolCall") ? "toolUse" : "stop";
      }
      if (nativeFinishReason) {
        flagOpenRouterEmptyStop(output, nativeFinishReason);
      }
      if (output.stopReason === "error") {
        throw new Error(output.errorMessage || "Provider returned an error stop reason");
      }
      if (compat.supportsFinishReason && !hasFinishReason || output.stopReason === "pending") {
        throw new Error("Stream ended without finish_reason");
      }
      stream4.push({ type: "done", reason: output.stopReason, message: output });
      stream4.end();
    } catch (error) {
      for (const block of output.content) {
        if (block.type === "thinking") {
          applyStreamedReplayData(block);
        }
      }
      output.stopReason = options?.signal?.aborted ? "aborted" : "error";
      output.errorMessage = formatProviderError(normalizeProviderError(error));
      const rawMetadata = error?.error?.metadata?.raw;
      if (rawMetadata && !output.errorMessage.includes(String(rawMetadata))) {
        output.errorMessage += `
${rawMetadata}`;
      }
      stream4.push({ type: "error", reason: output.stopReason, error: output });
      stream4.end();
    }
  })();
  return stream4;
};
var streamSimple2 = (model, context, options) => {
  getClientApiKey(model.provider, options?.apiKey, options?.headers);
  const base = {
    ...buildBaseOptions(model, context, options, options?.apiKey),
    toolChoice: options?.toolChoice
  };
  const clampedReasoning = options?.reasoning ? clampThinkingLevel(model, options.reasoning) : void 0;
  const reasoningEffort = clampedReasoning === "off" ? void 0 : clampedReasoning;
  return stream2(model, context, {
    ...base,
    reasoningEffort,
    thinkingBudgets: options?.thinkingBudgets
  });
};
function createClient2(model, context, apiKey, optionsHeaders, identity, fetch, sessionId, compat = getCompat(model)) {
  const headers = { ...getIdentityHeaders(model, identity), ...model.headers };
  if (model.provider === "github-copilot") {
    const hasImages = hasCopilotVisionInput(context.messages);
    const copilotHeaders = buildCopilotDynamicHeaders({
      messages: context.messages,
      hasImages
    });
    Object.assign(headers, copilotHeaders);
  }
  if (sessionId && compat.sendSessionAffinityHeaders) {
    if (compat.sessionAffinityFormat === "openrouter") {
      headers["x-session-id"] = sessionId;
    } else {
      if (compat.sessionAffinityFormat === "openai") {
        headers.session_id = sessionId;
      }
      headers["x-client-request-id"] = sessionId;
      headers["x-session-affinity"] = sessionId;
    }
  }
  if (optionsHeaders) {
    Object.assign(headers, optionsHeaders);
  }
  return new OpenAI({
    apiKey,
    baseURL: model.baseUrl,
    dangerouslyAllowBrowser: true,
    fetch,
    defaultHeaders: headers
  });
}
function buildParams2(model, context, options, compat = getCompat(model), cacheRetention = resolveCacheRetention2(options?.cacheRetention, options?.env), grammarToolInputProperties = createGrammarToolInputProperties(getDeclaredTools(context.messages), compat.supportsOpenAIGrammarTools)) {
  const transcriptTools = resolveTranscriptTools(context.messages, compat.supportsMidConvoSystemMessages === true && compat.supportsMidConvoToolAdditions === true ? "additions" : "none");
  const messages = convertMessages2(model, context, compat, {
    grammarToolInputProperties
  });
  const cacheControl = getCompatCacheControl(compat, cacheRetention);
  const promptCacheKeyMode = compat.promptCacheKeyMode ?? "auto";
  const supportsPromptCacheKey = promptCacheKeyMode === "enabled" || promptCacheKeyMode === "auto" && (model.baseUrl.includes("api.openai.com") || cacheRetention === "long" && compat.supportsLongCacheRetention);
  const params = {
    model: model.id,
    messages,
    stream: true,
    prompt_cache_key: cacheRetention !== "none" && supportsPromptCacheKey ? clampOpenAIPromptCacheKey(options?.sessionId) : void 0,
    prompt_cache_retention: cacheRetention === "long" && compat.supportsLongCacheRetention ? "24h" : void 0
  };
  if (compat.supportsUsageInStreaming !== false) {
    params.stream_options = { include_usage: true };
  }
  if (compat.supportsStore) {
    params.store = false;
  }
  if (options?.maxTokens) {
    if (compat.maxTokensField === "max_tokens") {
      params.max_tokens = options.maxTokens;
    } else {
      params.max_completion_tokens = options.maxTokens;
    }
  }
  if (options?.temperature !== void 0) {
    params.temperature = options.temperature;
  }
  if (transcriptTools.requestTools.length > 0) {
    params.tools = convertTools2(transcriptTools.requestTools, compat);
    if (compat.zaiToolStream) {
      params.tool_stream = true;
    }
  } else if (compat.requiresToolsWithToolHistory && hasToolHistory(context.messages)) {
    params.tools = [];
  }
  if (cacheControl) {
    applyAnthropicCacheControl(messages, params.tools, cacheControl);
  }
  if (options?.toolChoice) {
    params.tool_choice = options.toolChoice;
  }
  if (compat.vllmPriority !== void 0) {
    params.priority = compat.vllmPriority;
  }
  const thinkingTokenBudgetField = resolveThinkingTokenBudgetField(compat);
  const thinkingBudget = resolveClampedThinkingBudget(model, options, params);
  if (compat.thinkingFormat === "zai" && model.reasoning) {
    const zaiParams = params;
    zaiParams.thinking = options?.reasoningEffort ? { type: "enabled", clear_thinking: false } : { type: "disabled" };
    if (options?.reasoningEffort && compat.supportsReasoningEffort) {
      const mappedEffort = model.thinkingLevelMap?.[options.reasoningEffort];
      const effort = mappedEffort === void 0 ? options.reasoningEffort : mappedEffort;
      if (typeof effort === "string") {
        zaiParams.reasoning_effort = effort;
      }
    }
  } else if (compat.thinkingFormat === "qwen" && model.reasoning) {
    params.enable_thinking = !!options?.reasoningEffort;
    if (options?.reasoningEffort && compat.supportsReasoningEffort) {
      const effort = model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
      if (typeof effort === "string") {
        params.reasoning_effort = effort;
      }
    }
  } else if (compat.thinkingFormat === "qwen-chat-template" && model.reasoning) {
    params.chat_template_kwargs = {
      enable_thinking: !!options?.reasoningEffort,
      preserve_thinking: true
    };
  } else if (compat.thinkingFormat === "chat-template" && model.reasoning) {
    const chatTemplateKwargs = buildChatTemplateValues(model, options, compat.chatTemplateKwargs, thinkingBudget);
    if (chatTemplateKwargs) {
      params.chat_template_kwargs = chatTemplateKwargs;
    }
  } else if (compat.thinkingFormat === "baseten" && model.reasoning) {
    const basetenParams = params;
    const chatTemplateArgs = buildChatTemplateValues(model, options, compat.chatTemplateArgs, thinkingBudget);
    if (chatTemplateArgs) {
      basetenParams.chat_template_args = chatTemplateArgs;
    }
    if (compat.supportsReasoningEffort) {
      const requestedEffort = options?.reasoningEffort;
      const mappedEffort = requestedEffort ? model.thinkingLevelMap?.[requestedEffort] : model.thinkingLevelMap?.off;
      const effort = mappedEffort === void 0 ? requestedEffort : mappedEffort;
      if (typeof effort === "string") {
        basetenParams.reasoning_effort = effort;
      }
    }
  } else if (compat.thinkingFormat === "deepseek" && model.reasoning) {
    if (options?.reasoningEffort) {
      params.thinking = { type: "enabled" };
    } else if (model.thinkingLevelMap?.off !== null) {
      params.thinking = { type: "disabled" };
    }
    if (options?.reasoningEffort && compat.supportsReasoningEffort) {
      params.reasoning_effort = model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
    }
  } else if (compat.thinkingFormat === "openrouter" && model.reasoning) {
    const openRouterParams = params;
    if (options?.reasoningEffort) {
      openRouterParams.reasoning = {
        effort: model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort
      };
    } else if (model.thinkingLevelMap?.off !== null) {
      openRouterParams.reasoning = { effort: model.thinkingLevelMap?.off ?? "none" };
    }
  } else if (compat.thinkingFormat === "together" && model.reasoning) {
    const togetherParams = params;
    togetherParams.reasoning = { enabled: !!options?.reasoningEffort };
    if (options?.reasoningEffort && compat.supportsReasoningEffort) {
      togetherParams.reasoning_effort = model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
    }
  } else if (compat.thinkingFormat === "string-thinking" && model.reasoning) {
    const stringThinkingParams = params;
    if (options?.reasoningEffort) {
      stringThinkingParams.thinking = model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
    } else if (model.thinkingLevelMap?.off !== null) {
      stringThinkingParams.thinking = model.thinkingLevelMap?.off ?? "none";
    }
  } else if (options?.reasoningEffort && model.reasoning && compat.supportsReasoningEffort) {
    params.reasoning_effort = model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
  } else if (!options?.reasoningEffort && model.reasoning && compat.supportsReasoningEffort) {
    const offValue = model.thinkingLevelMap?.off;
    if (typeof offValue === "string") {
      params.reasoning_effort = offValue;
    }
  }
  if (thinkingTokenBudgetField && thinkingBudget !== void 0) {
    Object.assign(params, { [thinkingTokenBudgetField]: thinkingBudget });
  }
  if (model.compat?.openRouterRouting) {
    params.provider = model.compat.openRouterRouting;
  }
  if (model.compat?.vercelGatewayRouting) {
    const routing = model.compat.vercelGatewayRouting;
    if (routing.only || routing.order) {
      const gatewayOptions = {};
      if (routing.only)
        gatewayOptions.only = routing.only;
      if (routing.order)
        gatewayOptions.order = routing.order;
      params.providerOptions = { gateway: gatewayOptions };
    }
  }
  const samplingParams = resolveSamplingParams(model, options?.reasoningEffort ?? "off", options?.samplingParams);
  if (samplingParams) {
    Object.assign(params, samplingParams);
  }
  return params;
}
function resolveThinkingTokenBudgetField(compat) {
  if (compat.thinkingTokenBudgetField)
    return compat.thinkingTokenBudgetField;
  if (compat.supportsThinkingTokenBudget)
    return "thinking_token_budget";
  return void 0;
}
function resolveClampedThinkingBudget(model, options, params) {
  if (!options?.reasoningEffort || !model.reasoning)
    return void 0;
  const ceiling = params.max_tokens ?? params.max_completion_tokens ?? model.maxTokens;
  const budget = clampThinkingBudgetToAnswerRoom(thinkingBudgetForLevel(options.reasoningEffort, options.thinkingBudgets), ceiling);
  return budget > 0 ? budget : void 0;
}
function buildChatTemplateValues(model, options, values, thinkingBudget) {
  const resolvedValues = {};
  for (const [key, value] of Object.entries(values)) {
    const resolved = resolveChatTemplateKwargValue(model, options, value, thinkingBudget);
    if (resolved !== void 0) {
      resolvedValues[key] = resolved;
    }
  }
  return Object.keys(resolvedValues).length > 0 ? resolvedValues : void 0;
}
function resolveChatTemplateKwargValue(model, options, value, thinkingBudget) {
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const reasoningEffort = options?.reasoningEffort;
  if (!reasoningEffort && value.omitWhenOff) {
    return void 0;
  }
  if (value.$var === "thinking.enabled") {
    return !!reasoningEffort;
  }
  if (value.$var === "thinking.budget") {
    return thinkingBudget;
  }
  const mappedValue = reasoningEffort ? model.thinkingLevelMap?.[reasoningEffort] : model.thinkingLevelMap?.off;
  return mappedValue === void 0 ? reasoningEffort : typeof mappedValue === "string" ? mappedValue : void 0;
}
function getCompatCacheControl(compat, cacheRetention) {
  if (compat.cacheControlFormat !== "anthropic" || cacheRetention === "none") {
    return void 0;
  }
  const ttl = cacheRetention === "long" && compat.supportsLongCacheRetention ? "1h" : void 0;
  return { type: "ephemeral", ...ttl ? { ttl } : {} };
}
function applyAnthropicCacheControl(messages, tools, cacheControl) {
  addCacheControlToSystemPrompt(messages, cacheControl);
  addCacheControlToLastTool(tools, cacheControl);
  addCacheControlToLastConversationMessage(messages, cacheControl);
}
function addCacheControlToSystemPrompt(messages, cacheControl) {
  for (const message of messages) {
    if (message.role === "system" || message.role === "developer") {
      addCacheControlToInstructionMessage(message, cacheControl);
      return;
    }
  }
}
function addCacheControlToLastConversationMessage(messages, cacheControl) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role === "user" || message.role === "assistant" || message.role === "tool") {
      if (addCacheControlToMessage(message, cacheControl)) {
        return;
      }
    }
  }
}
function addCacheControlToLastTool(tools, cacheControl) {
  if (!tools || tools.length === 0) {
    return;
  }
  const lastTool = tools[tools.length - 1];
  lastTool.cache_control = cacheControl;
}
function addCacheControlToInstructionMessage(message, cacheControl) {
  return addCacheControlToTextContent(message, cacheControl);
}
function addCacheControlToMessage(message, cacheControl) {
  if (message.role === "user" || message.role === "assistant" || message.role === "tool") {
    return addCacheControlToTextContent(message, cacheControl);
  }
  return false;
}
function addCacheControlToTextContent(message, cacheControl) {
  const content = message.content;
  if (typeof content === "string") {
    if (content.length === 0) {
      return false;
    }
    message.content = [
      {
        type: "text",
        text: content,
        cache_control: cacheControl
      }
    ];
    return true;
  }
  if (!Array.isArray(content)) {
    return false;
  }
  for (let i = content.length - 1; i >= 0; i--) {
    const part = content[i];
    if (part?.type === "text") {
      const textPart = part;
      textPart.cache_control = cacheControl;
      return true;
    }
  }
  return false;
}
function convertMessages2(model, context, compat, options) {
  const normalizedContext = resolveTranscript(context, compat.supportsMidConvoSystemMessages);
  const params = [];
  const normalizeToolCallId2 = (id) => {
    if (id.includes("|")) {
      const separatorIndex = id.indexOf("|");
      const callId = id.slice(0, separatorIndex).replace(/[^a-zA-Z0-9_-]/g, "_");
      const itemId = id.slice(separatorIndex + 1).replace(/[^a-zA-Z0-9_-]/g, "_");
      const combinedId = itemId.length > 0 ? `${callId}_${itemId}` : callId;
      if (combinedId.length <= 40) {
        return combinedId;
      }
      const hash = shortHash(id).slice(0, 8);
      const prefix = callId.slice(0, Math.max(1, 40 - hash.length - 1));
      return `${prefix}_${hash}`;
    }
    if (model.provider === "openai")
      return id.length > 40 ? id.slice(0, 40) : id;
    return id;
  };
  const transformedMessages = transformMessages(normalizedContext.messages, model, (id) => normalizeToolCallId2(id));
  const transcriptTools = resolveTranscriptTools(normalizedContext.messages, compat.supportsMidConvoSystemMessages === true && compat.supportsMidConvoToolAdditions === true ? "additions" : "none");
  const instructionRole = model.reasoning && compat.supportsDeveloperRole ? "developer" : "system";
  let lastRole = null;
  let systemIndex = 0;
  for (let i = 0; i < transformedMessages.length; i++) {
    const msg = transformedMessages[i];
    if (compat.requiresAssistantAfterToolResult && lastRole === "toolResult" && msg.role === "user") {
      params.push({
        role: "assistant",
        content: "I have processed the tool results."
      });
    }
    if (msg.role === "system") {
      const addedTools = systemIndex++ >= transcriptTools.foldedSystemMessages ? msg.toolsAdded ?? [] : [];
      if (addedTools.length > 0) {
        const kimiToolMessage = {
          role: "system",
          tools: convertTools2(addedTools, compat)
        };
        params.push(kimiToolMessage);
      }
      const text = i === 0 ? getSystemMessageText(msg) : renderSystemMessageUpdate(msg);
      if (text.length > 0) {
        params.push({ role: instructionRole, content: sanitizeSurrogates(text) });
      }
    } else if (msg.role === "user") {
      if (typeof msg.content === "string") {
        params.push({
          role: "user",
          content: sanitizeSurrogates(msg.content)
        });
      } else {
        const content = msg.content.filter((item) => item.type !== "text" || item.text.length > 0).map((item) => {
          if (item.type === "text") {
            return {
              type: "text",
              text: sanitizeSurrogates(item.text)
            };
          } else {
            return {
              type: "image_url",
              image_url: {
                url: `data:${item.mimeType};base64,${item.data}`
              }
            };
          }
        });
        if (content.length === 0)
          continue;
        params.push({
          role: "user",
          content
        });
      }
    } else if (msg.role === "assistant") {
      const assistantMsg = {
        role: "assistant",
        content: compat.requiresAssistantAfterToolResult || compat.requiresNonNullAssistantContent ? "" : null
      };
      const assistantTextParts = msg.content.filter(isTextContentBlock).filter((block) => block.text.trim().length > 0).map((block) => ({
        type: "text",
        text: sanitizeSurrogates(block.text)
      }));
      const assistantText = assistantTextParts.map((part) => part.text).join("");
      const thinkingBlocks = msg.content.filter(isThinkingContentBlock);
      const toolCalls = msg.content.filter(isToolCallBlock);
      const reasoningReplay = resolveReasoningReplay(thinkingBlocks, toolCalls);
      const nonEmptyThinkingBlocks = thinkingBlocks.filter((block) => block.thinking.trim().length > 0);
      if (nonEmptyThinkingBlocks.length > 0) {
        if (compat.requiresThinkingAsText) {
          const thinkingText = nonEmptyThinkingBlocks.map((block) => sanitizeSurrogates(block.thinking)).join("\n\n");
          assistantMsg.content = [{ type: "text", text: thinkingText }, ...assistantTextParts];
        } else {
          if (assistantText.length > 0) {
            assistantMsg.content = assistantText;
          }
          if (reasoningReplay?.kind !== "details") {
            let field = reasoningReplay?.field;
            if (model.provider === "opencode-go" && field === "reasoning") {
              field = "reasoning_content";
            }
            if (field) {
              assistantMsg[field] = nonEmptyThinkingBlocks.map((block) => block.thinking).join("\n");
            }
          }
        }
      } else if (assistantText.length > 0) {
        assistantMsg.content = assistantText;
      }
      if (toolCalls.length > 0) {
        assistantMsg.tool_calls = toolCalls.map((tc) => {
          const customInputProperty = options?.grammarToolInputProperties?.get(tc.name);
          if (customInputProperty !== void 0) {
            return {
              id: tc.id,
              type: "custom",
              custom: {
                name: tc.name,
                input: sanitizeSurrogates(getGrammarToolInput(tc.name, tc.arguments, customInputProperty))
              }
            };
          }
          return {
            id: tc.id,
            type: "function",
            function: {
              name: tc.name,
              arguments: JSON.stringify(tc.arguments)
            }
          };
        });
      }
      if (reasoningReplay?.kind === "details") {
        assistantMsg.reasoning_details = reasoningReplay.details;
      } else if (reasoningReplay?.kind === "opaque") {
        assistantMsg.reasoning_opaque = reasoningReplay.opaque;
      }
      if (compat.requiresReasoningContentOnAssistantMessages && model.reasoning && assistantMsg.reasoning_content === void 0) {
        assistantMsg.reasoning_content = "";
      }
      const content = assistantMsg.content;
      const hasContent = content !== null && content !== void 0 && (typeof content === "string" ? content.length > 0 : content.length > 0);
      if (!hasContent && !assistantMsg.tool_calls) {
        continue;
      }
      params.push(assistantMsg);
    } else if (msg.role === "toolResult") {
      const imageBlocks = [];
      let j = i;
      for (; j < transformedMessages.length && transformedMessages[j].role === "toolResult"; j++) {
        const toolMsg = transformedMessages[j];
        const textResult = toolMsg.content.filter(isTextContentBlock).map((block) => block.text).join("\n");
        const hasImages = toolMsg.content.some((c) => c.type === "image");
        const hasText = textResult.trim().length > 0;
        const toolResultText = hasText ? textResult : hasImages ? "(see attached image)" : "(no tool output)";
        const toolResultMsg = {
          role: "tool",
          content: sanitizeSurrogates(toolResultText),
          tool_call_id: toolMsg.toolCallId
        };
        if (compat.requiresToolResultName && toolMsg.toolName) {
          toolResultMsg.name = toolMsg.toolName;
        }
        params.push(toolResultMsg);
        if (hasImages && model.input.includes("image")) {
          for (const block of toolMsg.content) {
            if (isImageContentBlock(block)) {
              imageBlocks.push({
                type: "image_url",
                image_url: {
                  url: `data:${block.mimeType};base64,${block.data}`
                }
              });
            }
          }
        }
      }
      i = j - 1;
      if (imageBlocks.length > 0) {
        if (compat.requiresAssistantAfterToolResult) {
          params.push({
            role: "assistant",
            content: "I have processed the tool results."
          });
        }
        params.push({
          role: "user",
          content: [
            {
              type: "text",
              text: "Attached image(s) from tool result:"
            },
            ...imageBlocks
          ]
        });
        lastRole = "user";
      } else {
        lastRole = "toolResult";
      }
      continue;
    }
    lastRole = msg.role;
  }
  return params;
}
function resolveReasoningReplay(thinkingBlocks, toolCalls) {
  const signatures = thinkingBlocks.map((block) => decodeThinkingSignature(block.thinkingSignature));
  const details = signatures.find((signature) => signature?.kind === "details");
  if (details)
    return details;
  const legacyDetails = toolCalls.map((toolCall) => decodeLegacyToolCallReasoningDetail(toolCall.thoughtSignature)).filter((detail) => detail !== void 0);
  if (legacyDetails.length > 0)
    return { kind: "details", details: legacyDetails };
  const opaque = signatures.findLast((signature) => signature?.kind === "opaque");
  if (opaque)
    return opaque;
  const firstWithText = signatures[thinkingBlocks.findIndex((block) => block.thinking.trim().length > 0)];
  return firstWithText?.kind === "field" ? firstWithText : void 0;
}
function convertTools2(tools, compat) {
  return tools.map((tool) => {
    const grammar = resolveGrammarConstrainedSampling(tool, compat.supportsOpenAIGrammarTools);
    if (grammar) {
      return {
        type: "custom",
        custom: {
          name: tool.name,
          description: tool.description,
          format: {
            type: "grammar",
            grammar: {
              syntax: grammar.format,
              definition: grammar.definition
            }
          }
        }
      };
    }
    const strict = resolveJsonSchemaStrictSampling(tool, compat.supportsStrictMode !== false);
    return {
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: getJsonSchemaToolParameters(tool, strict),
        // Only include strict if provider supports it. Some reject unknown fields.
        ...compat.supportsStrictMode !== false && { strict: strict ?? false }
      }
    };
  });
}
function parseChunkUsage(rawUsage, model) {
  const promptTokens = rawUsage.prompt_tokens || 0;
  const cacheReadTokens = rawUsage.prompt_tokens_details?.cached_tokens ?? rawUsage.prompt_cache_hit_tokens ?? rawUsage.cached_tokens ?? 0;
  const cacheWriteTokens = rawUsage.prompt_tokens_details?.cache_write_tokens || 0;
  const input = Math.max(0, promptTokens - cacheReadTokens - cacheWriteTokens);
  const outputTokens = rawUsage.completion_tokens || 0;
  const usage = {
    input,
    output: outputTokens,
    cacheRead: cacheReadTokens,
    cacheWrite: cacheWriteTokens,
    reasoning: rawUsage.completion_tokens_details?.reasoning_tokens || rawUsage.reasoning_tokens || 0,
    totalTokens: input + outputTokens + cacheReadTokens + cacheWriteTokens,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
  };
  calculateCost(model, usage);
  if (isOpenRouterModel(model)) {
    applyOpenRouterReportedCost(usage, rawUsage);
  }
  return usage;
}
function mapStopReason3(reason) {
  if (reason === null)
    return { stopReason: "stop" };
  switch (reason) {
    case "stop":
    case "end":
      return { stopReason: "stop" };
    case "length":
      return { stopReason: "length" };
    case "function_call":
    case "tool_calls":
      return { stopReason: "toolUse" };
    case "content_filter":
      return { stopReason: "error", errorMessage: "Provider finish_reason: content_filter" };
    case "network_error":
      return { stopReason: "error", errorMessage: "Provider finish_reason: network_error" };
    default:
      return {
        stopReason: "error",
        errorMessage: `Provider finish_reason: ${reason}`
      };
  }
}
function detectCompat(model) {
  const provider = model.provider;
  const baseUrl = model.baseUrl;
  const isZai = provider === "zai" || provider === "zai-coding-cn" || baseUrl.includes("api.z.ai") || baseUrl.includes("open.bigmodel.cn");
  const isTogether = provider === "together" || baseUrl.includes("api.together.ai") || baseUrl.includes("api.together.xyz");
  const isMoonshot = provider === "moonshotai" || provider === "moonshotai-cn" || baseUrl.includes("api.moonshot.");
  const isOpenRouter2 = provider === "openrouter" || baseUrl.includes("openrouter.ai");
  const isCloudflareWorkersAI = provider === "cloudflare-workers-ai" || baseUrl.includes("api.cloudflare.com");
  const isCloudflareAiGateway = provider === "cloudflare-ai-gateway" || baseUrl.includes("gateway.ai.cloudflare.com");
  const isNvidia = provider === "nvidia" || baseUrl.includes("integrate.api.nvidia.com");
  const isAntLing = provider === "ant-ling" || baseUrl.includes("api.ant-ling.com");
  const isCerebras = provider === "cerebras" || baseUrl.includes("cerebras.ai");
  const isDeepSeek = provider === "deepseek" || baseUrl.toLowerCase().includes("deepseek.com");
  const isNonStandard = isNvidia || isCerebras || provider === "xai" || baseUrl.includes("api.x.ai") || isTogether || baseUrl.includes("chutes.ai") || isDeepSeek || isZai || isMoonshot || provider === "opencode" || baseUrl.includes("opencode.ai") || isCloudflareWorkersAI || isCloudflareAiGateway || isAntLing;
  const useMaxTokens = baseUrl.includes("chutes.ai") || isDeepSeek || isMoonshot || isCloudflareAiGateway || isTogether || isNvidia || isAntLing || isZai;
  const isGrok = provider === "xai" || baseUrl.includes("api.x.ai");
  const isOpenAI = provider === "openai" || baseUrl.includes("api.openai.com");
  const cacheControlFormat = provider === "openrouter" && model.id.startsWith("anthropic/") ? "anthropic" : void 0;
  return {
    supportsStore: !isNonStandard,
    supportsDeveloperRole: isOpenAI,
    supportsReasoningEffort: !isGrok && !isZai && !isMoonshot && !isTogether && !isCloudflareAiGateway && !isNvidia && !isAntLing,
    supportsUsageInStreaming: true,
    supportsFinishReason: true,
    maxTokensField: useMaxTokens ? "max_tokens" : "max_completion_tokens",
    requiresToolResultName: false,
    requiresAssistantAfterToolResult: false,
    requiresNonNullAssistantContent: false,
    requiresToolsWithToolHistory: false,
    requiresThinkingAsText: false,
    requiresReasoningContentOnAssistantMessages: isDeepSeek,
    thinkingFormat: isDeepSeek || isAntLing ? "deepseek" : isZai ? "zai" : isTogether ? "together" : isOpenRouter2 ? "openrouter" : "openai",
    openRouterRouting: {},
    vercelGatewayRouting: {},
    chatTemplateKwargs: {},
    chatTemplateArgs: {},
    zaiToolStream: false,
    supportsThinkingTokenBudget: false,
    thinkingTokenBudgetField: void 0,
    // OpenAI compatibility alone does not imply strict JSON-schema tool support.
    supportsStrictMode: false,
    supportsOpenAIGrammarTools: false,
    supportsMidConvoSystemMessages: false,
    supportsMidConvoToolAdditions: false,
    cacheControlFormat,
    sendSessionAffinityHeaders: isOpenRouter2,
    sessionAffinityFormat: isOpenRouter2 ? "openrouter" : "openai",
    supportsLongCacheRetention: !(isTogether || isCloudflareWorkersAI || isCloudflareAiGateway || isNvidia || isAntLing)
  };
}
function getCompat(model) {
  const detected = detectCompat(model);
  if (!model.compat)
    return detected;
  return {
    supportsStore: model.compat.supportsStore ?? detected.supportsStore,
    supportsDeveloperRole: model.compat.supportsDeveloperRole ?? detected.supportsDeveloperRole,
    supportsReasoningEffort: model.compat.supportsReasoningEffort ?? detected.supportsReasoningEffort,
    supportsUsageInStreaming: model.compat.supportsUsageInStreaming ?? detected.supportsUsageInStreaming,
    supportsFinishReason: model.compat.supportsFinishReason ?? detected.supportsFinishReason,
    maxTokensField: model.compat.maxTokensField ?? detected.maxTokensField,
    requiresToolResultName: model.compat.requiresToolResultName ?? detected.requiresToolResultName,
    requiresAssistantAfterToolResult: model.compat.requiresAssistantAfterToolResult ?? detected.requiresAssistantAfterToolResult,
    requiresNonNullAssistantContent: model.compat.requiresNonNullAssistantContent ?? detected.requiresNonNullAssistantContent,
    requiresToolsWithToolHistory: model.compat.requiresToolsWithToolHistory ?? detected.requiresToolsWithToolHistory,
    requiresThinkingAsText: model.compat.requiresThinkingAsText ?? detected.requiresThinkingAsText,
    requiresReasoningContentOnAssistantMessages: model.compat.requiresReasoningContentOnAssistantMessages ?? detected.requiresReasoningContentOnAssistantMessages,
    thinkingFormat: model.compat.thinkingFormat === "ant-ling" ? "deepseek" : model.compat.thinkingFormat ?? detected.thinkingFormat,
    openRouterRouting: model.compat.openRouterRouting ?? {},
    vercelGatewayRouting: model.compat.vercelGatewayRouting ?? detected.vercelGatewayRouting,
    chatTemplateKwargs: model.compat.chatTemplateKwargs ?? detected.chatTemplateKwargs,
    chatTemplateArgs: model.compat.chatTemplateArgs ?? detected.chatTemplateArgs,
    zaiToolStream: model.compat.zaiToolStream ?? detected.zaiToolStream,
    supportsThinkingTokenBudget: model.compat.supportsThinkingTokenBudget ?? detected.supportsThinkingTokenBudget,
    thinkingTokenBudgetField: model.compat.thinkingTokenBudgetField ?? detected.thinkingTokenBudgetField,
    supportsStrictMode: model.compat.supportsStrictMode ?? detected.supportsStrictMode,
    supportsOpenAIGrammarTools: model.compat.supportsOpenAIGrammarTools ?? detected.supportsOpenAIGrammarTools,
    supportsMidConvoSystemMessages: model.compat.supportsMidConvoSystemMessages ?? detected.supportsMidConvoSystemMessages,
    supportsMidConvoToolAdditions: model.compat.supportsMidConvoToolAdditions ?? detected.supportsMidConvoToolAdditions,
    cacheControlFormat: model.compat.cacheControlFormat ?? detected.cacheControlFormat,
    sendSessionAffinityHeaders: model.compat.sendSessionAffinityHeaders ?? detected.sendSessionAffinityHeaders,
    sessionAffinityFormat: model.compat.sessionAffinityFormat ?? detected.sessionAffinityFormat,
    supportsLongCacheRetention: model.compat.supportsLongCacheRetention ?? detected.supportsLongCacheRetention,
    promptCacheKeyMode: model.compat.promptCacheKeyMode,
    vllmPriority: model.compat.vllmPriority
  };
}

// node_modules/openkodo-pi-ai/dist/api/openai-responses.js
var openai_responses_exports = {};
__export(openai_responses_exports, {
  stream: () => stream3,
  streamSimple: () => streamSimple3
});
import OpenAI2 from "openai";

// node_modules/openkodo-pi-ai/dist/api/openai-responses-shared.js
function encodeTextSignatureV1(id, phase) {
  const payload = { v: 1, id };
  if (phase)
    payload.phase = phase;
  return JSON.stringify(payload);
}
function parseTextSignature(signature) {
  if (!signature)
    return void 0;
  if (signature.startsWith("{")) {
    try {
      const parsed = JSON.parse(signature);
      if (parsed.v === 1 && typeof parsed.id === "string") {
        if (parsed.phase === "commentary" || parsed.phase === "final_answer") {
          return { id: parsed.id, phase: parsed.phase };
        }
        return { id: parsed.id };
      }
    } catch {
    }
  }
  return { id: signature };
}
function convertToolResultOutput(model, content) {
  const textResult = content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
  const images = content.filter((c) => c.type === "image");
  const hasText = textResult.trim().length > 0;
  if (images.length === 0 || !model.input.includes("image")) {
    return sanitizeSurrogates(hasText ? textResult : images.length > 0 ? "(see attached image)" : "(no tool output)");
  }
  const output = [];
  if (hasText) {
    output.push({ type: "input_text", text: sanitizeSurrogates(textResult) });
  }
  for (const image of images) {
    output.push({
      type: "input_image",
      detail: "auto",
      image_url: `data:${image.mimeType};base64,${image.data}`
    });
  }
  return output;
}
function getResponsesToolSupport(options) {
  if (options.supportsMidConvoSystemMessages && options.supportsAdditionalTools)
    return "changes";
  return options.supportsToolSearch ? "additions" : "none";
}
function renderIncrementalToolsNotice(unavailable) {
  const notice = "This is an incremental tools update. Previously declared tools remain available unless explicitly marked unavailable. A tool declared again here is available again, and its latest definition replaces the earlier one.";
  return unavailable.size > 0 ? `${notice}
Still unavailable: ${[...unavailable].join(", ")}.` : notice;
}
function renderToolRemovalNotice(names) {
  return `The following tools are no longer available. Do not call them:
${names.map((name2) => `- ${name2}`).join("\n")}`;
}
function prepareResponsesPrompt(model, context, allowedToolCallProviders, options) {
  const { input, requestTools, requestEffortBaseline } = renderResponsesTranscript(model, context, allowedToolCallProviders, options);
  return { input, requestTools: convertResponsesTools(requestTools, options?.toolOptions), requestEffortBaseline };
}
function renderResponsesTranscript(model, context, allowedToolCallProviders, options) {
  const normalizedContext = resolveTranscript(context, options?.supportsMidConvoSystemMessages);
  const messages = [];
  const normalizeIdPart = (part) => {
    const sanitized = part.replace(/[^a-zA-Z0-9_-]/g, "_");
    const normalized = sanitized.length > 64 ? sanitized.slice(0, 64) : sanitized;
    return normalized.replace(/_+$/, "");
  };
  const buildForeignResponsesItemId = (itemId) => {
    const normalized = `fc_${shortHash(itemId)}`;
    return normalized.length > 64 ? normalized.slice(0, 64) : normalized;
  };
  const normalizeToolCallId2 = (id, _targetModel, source) => {
    if (!allowedToolCallProviders.has(model.provider))
      return normalizeIdPart(id);
    if (!id.includes("|"))
      return normalizeIdPart(id);
    const [callId, itemId] = id.split("|");
    const normalizedCallId = normalizeIdPart(callId);
    const isForeignToolCall = source.provider !== model.provider || source.api !== model.api;
    let normalizedItemId = isForeignToolCall ? buildForeignResponsesItemId(itemId) : normalizeIdPart(itemId);
    if (!normalizedItemId.startsWith("fc_")) {
      normalizedItemId = normalizeIdPart(`fc_${normalizedItemId}`);
    }
    return `${normalizedCallId}|${normalizedItemId}`;
  };
  const transformedMessages = transformMessages(normalizedContext.messages, model, normalizeToolCallId2);
  const toolSupport = getResponsesToolSupport(options ?? {});
  const transcriptTools = resolveTranscriptTools(normalizedContext.messages, toolSupport);
  let declaredAdditionalTools = false;
  const unavailableTools = /* @__PURE__ */ new Set();
  const appendSystemToolAdditions = (message, seed) => {
    const tools = message.toolsAdded ?? [];
    for (const tool of tools)
      unavailableTools.delete(tool.name);
    if (tools.length === 0)
      return;
    if (toolSupport === "changes") {
      if (declaredAdditionalTools) {
        messages.push({ role: instructionRole, content: renderIncrementalToolsNotice(unavailableTools) });
      }
      declaredAdditionalTools = true;
      messages.push({
        type: "additional_tools",
        role: "developer",
        tools: convertResponsesTools(tools, options?.toolOptions)
      });
      return;
    }
    if (toolSupport !== "additions")
      return;
    const names = tools.map((tool) => tool.name);
    const callId = `pi_tool_load_${shortHash(`${seed}:${names.join(",")}`)}`;
    messages.push({
      type: "tool_search_call",
      call_id: callId,
      execution: "client",
      status: "completed",
      arguments: { query: names.join(" "), limit: names.length }
    });
    messages.push({
      type: "tool_search_output",
      call_id: callId,
      execution: "client",
      status: "completed",
      tools: convertResponsesTools(tools, { ...options?.toolOptions, toolSearchResult: true })
    });
  };
  let requestEffortBaseline;
  let previousEffort;
  const pushConfigurationUpdate = (effort) => {
    if (options?.effortBaseline === "initial") {
      if (previousEffort === effort)
        return;
      previousEffort = effort;
      if (requestEffortBaseline === void 0) {
        requestEffortBaseline = effort;
        return;
      }
    }
    messages.push({
      type: "configuration_update",
      reasoning: { effort }
    });
  };
  const compat = model.compat;
  const instructionRole = model.reasoning && compat?.supportsDeveloperRole !== false ? "developer" : "system";
  let msgIndex = 0;
  let sourceIndex = 0;
  let systemIndex = 0;
  for (const msg of transformedMessages) {
    const isLeadingSystemMessage = sourceIndex++ === 0 && msg.role === "system";
    if (msg.role === "system") {
      const anchorsToolChanges = systemIndex++ >= transcriptTools.foldedSystemMessages;
      if (anchorsToolChanges)
        appendSystemToolAdditions(msg, `system:${msgIndex}`);
      const parts = [isLeadingSystemMessage ? getSystemMessageText(msg) : renderSystemMessageUpdate(msg)];
      if (anchorsToolChanges) {
        const added = new Set((msg.toolsAdded ?? []).map((tool) => tool.name));
        const removed = (msg.toolsRemoved ?? []).map((tool) => tool.name).filter((name2) => !added.has(name2));
        if (removed.length > 0)
          parts.push(renderToolRemovalNotice(removed));
        for (const name2 of removed)
          unavailableTools.add(name2);
      }
      const text = parts.filter((part) => part.length > 0).join("\n\n");
      if (text.length > 0) {
        messages.push({ role: instructionRole, content: sanitizeSurrogates(text) });
      }
    } else if (msg.role === "user") {
      if (typeof msg.content === "string") {
        messages.push({
          role: "user",
          content: [{ type: "input_text", text: sanitizeSurrogates(msg.content) }]
        });
      } else {
        const content = msg.content.map((item) => {
          if (item.type === "text") {
            return {
              type: "input_text",
              text: sanitizeSurrogates(item.text)
            };
          }
          return {
            type: "input_image",
            detail: "auto",
            image_url: `data:${item.mimeType};base64,${item.data}`
          };
        });
        if (content.length === 0)
          continue;
        messages.push({
          role: "user",
          content
        });
      }
    } else if (msg.role === "assistant") {
      const output = [];
      const assistantMsg = msg;
      const isSameProviderAndApi = assistantMsg.provider === model.provider && assistantMsg.api === model.api;
      const isSameModel = isSameProviderAndApi && assistantMsg.model === model.id;
      const isDifferentModel = isSameProviderAndApi && assistantMsg.model !== model.id;
      let textBlockIndex = 0;
      for (const block of msg.content) {
        if (block.type === "thinking") {
          if (block.thinkingSignature) {
            const reasoningItem = JSON.parse(block.thinkingSignature);
            output.push(reasoningItem);
          }
        } else if (block.type === "text") {
          const textBlock = block;
          const parsedSignature = parseTextSignature(textBlock.textSignature);
          const fallbackMessageId = textBlockIndex === 0 ? `msg_pi_${msgIndex}` : `msg_pi_${msgIndex}_${textBlockIndex}`;
          textBlockIndex++;
          let msgId = parsedSignature?.id;
          if (!msgId) {
            msgId = fallbackMessageId;
          } else if (msgId.length > 64) {
            msgId = `msg_${shortHash(msgId)}`;
          }
          output.push({
            type: "message",
            role: "assistant",
            content: [{ type: "output_text", text: sanitizeSurrogates(textBlock.text), annotations: [] }],
            status: "completed",
            id: msgId,
            phase: parsedSignature?.phase
          });
        } else if (block.type === "toolCall") {
          const toolCall = block;
          const [callId, itemIdRaw] = toolCall.id.split("|");
          const customInputProperty = options?.grammarToolInputProperties?.get(toolCall.name);
          let itemId = itemIdRaw;
          const itemIdPrefix = customInputProperty === void 0 ? "fc_" : "ctc_";
          if (isDifferentModel || !itemId?.startsWith(itemIdPrefix)) {
            itemId = void 0;
          }
          const replayedCall = {
            id: itemId,
            call_id: callId,
            name: toolCall.name,
            status: "completed",
            ...isSameModel && toolCall.namespace !== void 0 ? { namespace: toolCall.namespace } : {}
          };
          if (customInputProperty !== void 0) {
            output.push({
              type: "custom_tool_call",
              ...replayedCall,
              input: sanitizeSurrogates(getGrammarToolInput(toolCall.name, toolCall.arguments, customInputProperty))
            });
          } else {
            output.push({
              type: "function_call",
              ...replayedCall,
              arguments: JSON.stringify(toolCall.arguments)
            });
          }
        }
      }
      if (output.length === 0)
        continue;
      if (options?.configurationUpdateEffort !== void 0 && isSameModel && msg.providerThinkingLevel !== void 0) {
        pushConfigurationUpdate(msg.providerThinkingLevel);
      }
      messages.push(...output);
    } else if (msg.role === "toolResult") {
      const [callId] = msg.toolCallId.split("|");
      const output = convertToolResultOutput(model, msg.content);
      if (options?.grammarToolInputProperties?.has(msg.toolName)) {
        messages.push({
          type: "custom_tool_call_output",
          call_id: callId,
          output
        });
      } else {
        messages.push({
          type: "function_call_output",
          call_id: callId,
          output
        });
      }
    }
    if (!isLeadingSystemMessage)
      msgIndex++;
  }
  if (options?.configurationUpdateEffort !== void 0)
    pushConfigurationUpdate(options.configurationUpdateEffort);
  return { input: messages, requestTools: transcriptTools.requestTools, requestEffortBaseline };
}
function convertResponsesTools(tools, options) {
  const defaultStrict = options?.strict === void 0 ? false : options.strict;
  const supportsStrictMode = options?.supportsStrictMode ?? true;
  const supportsOpenAIGrammarTools = options?.supportsOpenAIGrammarTools ?? false;
  return tools.map((tool) => {
    const grammar = resolveGrammarConstrainedSampling(tool, supportsOpenAIGrammarTools);
    if (grammar) {
      return {
        type: "custom",
        name: tool.name,
        description: tool.description,
        format: {
          type: "grammar",
          syntax: grammar.format,
          definition: grammar.definition
        },
        ...options?.toolSearchResult ? { defer_loading: true } : {}
      };
    }
    const constrainedStrict = resolveJsonSchemaStrictSampling(tool, supportsStrictMode);
    const strict = constrainedStrict ?? defaultStrict;
    const functionTool = {
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: getJsonSchemaToolParameters(tool, strict === true),
      ...options?.toolSearchResult ? { defer_loading: true } : {}
    };
    if (supportsStrictMode) {
      functionTool.strict = strict;
    }
    return functionTool;
  });
}
async function processResponsesStream(openaiStream, output, stream4, model, options) {
  let sawTerminalResponseEvent = false;
  const outputSlots = /* @__PURE__ */ new Map();
  const unfinishedToolCalls = /* @__PURE__ */ new Set();
  const reasoningBlocksById = /* @__PURE__ */ new Map();
  const applyMessagePhaseStopReason = (item) => {
    if (item.type === "message" && item.phase === "final_answer") {
      output.stopReason = "stop";
    }
  };
  const getSlot = (outputIndex, type) => {
    const slot = outputSlots.get(outputIndex);
    return slot?.type === type ? slot : void 0;
  };
  const pushToolCallDelta = (slot, delta) => {
    if (delta === void 0)
      return;
    stream4.push({
      type: "toolcall_delta",
      contentIndex: slot.contentIndex,
      delta,
      partial: output
    });
  };
  const createSlot = (outputIndex, item) => {
    if (item.type === "reasoning") {
      const block = { type: "thinking", thinking: "" };
      output.content.push(block);
      const slot = {
        type: "thinking",
        block,
        contentIndex: output.content.length - 1
      };
      outputSlots.set(outputIndex, slot);
      stream4.push({ type: "thinking_start", contentIndex: slot.contentIndex, partial: output });
      return slot;
    }
    if (item.type === "message") {
      applyMessagePhaseStopReason(item);
      const block = { type: "text", text: "" };
      output.content.push(block);
      const slot = { type: "text", block, contentIndex: output.content.length - 1 };
      outputSlots.set(outputIndex, slot);
      stream4.push({ type: "text_start", contentIndex: slot.contentIndex, partial: output });
      return slot;
    }
    if (item.type === "function_call") {
      const args = new ToolCallArgumentsStream();
      const block = {
        type: "toolCall",
        id: `${item.call_id}|${item.id}`,
        name: item.name,
        arguments: item.arguments ? args.append(item.arguments) : {},
        ...item.namespace !== void 0 ? { namespace: item.namespace } : {}
      };
      output.content.push(block);
      unfinishedToolCalls.add(block);
      const slot = {
        type: "toolCall",
        block,
        contentIndex: output.content.length - 1,
        input: { kind: "json", arguments: args }
      };
      outputSlots.set(outputIndex, slot);
      stream4.push({ type: "toolcall_start", contentIndex: slot.contentIndex, partial: output });
      return slot;
    }
    if (item.type === "custom_tool_call") {
      const inputProperty = options?.grammarToolInputProperties?.get(item.name) ?? "input";
      const input = item.input || "";
      const block = {
        type: "toolCall",
        id: `${item.call_id}|${item.id}`,
        name: item.name,
        arguments: { [inputProperty]: input },
        ...item.namespace !== void 0 ? { namespace: item.namespace } : {}
      };
      output.content.push(block);
      unfinishedToolCalls.add(block);
      const slot = {
        type: "toolCall",
        block,
        contentIndex: output.content.length - 1,
        input: customInput(inputProperty, input)
      };
      outputSlots.set(outputIndex, slot);
      stream4.push({ type: "toolcall_start", contentIndex: slot.contentIndex, partial: output });
      return slot;
    }
    return void 0;
  };
  const getOrCreateSlot = (outputIndex, item) => {
    return outputSlots.get(outputIndex) ?? createSlot(outputIndex, item);
  };
  const backfillReasoningSignatures = (responseOutput) => {
    for (const item of responseOutput) {
      if (item.type !== "reasoning" || !item.encrypted_content)
        continue;
      const block = reasoningBlocksById.get(item.id);
      if (!block?.thinkingSignature)
        continue;
      const storedItem = JSON.parse(block.thinkingSignature);
      if (storedItem.encrypted_content)
        continue;
      block.thinkingSignature = JSON.stringify({
        ...storedItem,
        encrypted_content: item.encrypted_content
      });
    }
  };
  const finalizeResponse = (response) => {
    sawTerminalResponseEvent = true;
    backfillReasoningSignatures(response.output ?? []);
    appendReasoningRemovals(output, response.input_transformations);
    if (response?.id) {
      output.responseId = response.id;
    }
    if (response?.usage) {
      const inputDetails = response.usage.input_tokens_details;
      const cachedTokens = inputDetails?.cached_tokens || 0;
      const cacheWriteTokens = inputDetails?.cache_write_tokens || 0;
      output.usage = {
        // OpenAI includes cached and cache-write tokens in input_tokens, so subtract both.
        input: Math.max(0, (response.usage.input_tokens || 0) - cachedTokens - cacheWriteTokens),
        output: response.usage.output_tokens || 0,
        cacheRead: cachedTokens,
        cacheWrite: cacheWriteTokens,
        reasoning: response.usage.output_tokens_details?.reasoning_tokens || 0,
        totalTokens: response.usage.total_tokens || 0,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
      };
    }
    calculateCost(model, output.usage);
    if (options?.applyServiceTierPricing) {
      const serviceTier = options.resolveServiceTier ? options.resolveServiceTier(response?.service_tier, options.serviceTier) : response?.service_tier ?? options.serviceTier;
      options.applyServiceTierPricing(output.usage, serviceTier);
    }
    const status = response?.status;
    const incompleteDetails = response?.incomplete_details;
    const incompleteReason = typeof incompleteDetails?.reason === "string" ? incompleteDetails.reason : void 0;
    output.rawStopReason = incompleteReason ? `${status}.${incompleteReason}` : status;
    const mappedStop = mapStopReason4(status, incompleteReason);
    output.stopReason = mappedStop.stopReason;
    if (mappedStop.errorMessage === void 0)
      delete output.errorMessage;
    else
      output.errorMessage = mappedStop.errorMessage;
    if (output.content.some((b) => b.type === "toolCall") && output.stopReason === "stop") {
      output.stopReason = "toolUse";
    }
  };
  for await (const event of openaiStream) {
    await options?.onProviderStreamEvent?.(event, model);
    if (event.type === "response.created") {
      output.responseId = event.response.id;
    } else if (event.type === "response.output_item.added") {
      createSlot(event.output_index, event.item);
    } else if (event.type === "response.reasoning_summary_text.delta") {
      const slot = getSlot(event.output_index, "thinking");
      if (!slot)
        continue;
      slot.block.thinking += event.delta;
      stream4.push({
        type: "thinking_delta",
        contentIndex: slot.contentIndex,
        delta: event.delta,
        partial: output
      });
    } else if (event.type === "response.reasoning_summary_part.done") {
      const slot = getSlot(event.output_index, "thinking");
      if (!slot)
        continue;
      slot.block.thinking += "\n\n";
      stream4.push({
        type: "thinking_delta",
        contentIndex: slot.contentIndex,
        delta: "\n\n",
        partial: output
      });
    } else if (event.type === "response.reasoning_text.delta") {
      const slot = getSlot(event.output_index, "thinking");
      if (!slot)
        continue;
      slot.block.thinking += event.delta;
      stream4.push({
        type: "thinking_delta",
        contentIndex: slot.contentIndex,
        delta: event.delta,
        partial: output
      });
    } else if (event.type === "response.output_text.delta") {
      const slot = getSlot(event.output_index, "text");
      if (!slot)
        continue;
      slot.block.text += event.delta;
      stream4.push({
        type: "text_delta",
        contentIndex: slot.contentIndex,
        delta: event.delta,
        partial: output
      });
    } else if (event.type === "response.refusal.delta") {
      const slot = getSlot(event.output_index, "text");
      if (!slot)
        continue;
      slot.block.text += event.delta;
      stream4.push({
        type: "text_delta",
        contentIndex: slot.contentIndex,
        delta: event.delta,
        partial: output
      });
    } else if (event.type === "response.function_call_arguments.delta") {
      const slot = getSlot(event.output_index, "toolCall");
      if (slot?.input.kind !== "json")
        continue;
      slot.block.arguments = slot.input.arguments.append(event.delta);
      pushToolCallDelta(slot, event.delta);
    } else if (event.type === "response.function_call_arguments.done") {
      const slot = getSlot(event.output_index, "toolCall");
      if (slot?.input.kind !== "json")
        continue;
      const replaced = slot.input.arguments.replace(event.arguments);
      slot.block.arguments = replaced.arguments;
      if (replaced.delta)
        pushToolCallDelta(slot, replaced.delta);
    } else if (event.type === "response.custom_tool_call_input.delta") {
      const slot = getSlot(event.output_index, "toolCall");
      if (slot?.input.kind !== "custom")
        continue;
      pushToolCallDelta(slot, appendCustomInput(slot.block, slot.input, event.delta));
    } else if (event.type === "response.custom_tool_call_input.done") {
      const slot = getSlot(event.output_index, "toolCall");
      if (slot?.input.kind !== "custom")
        continue;
      pushToolCallDelta(slot, closeCustomInput(slot.block, slot.input, event.input));
    } else if (event.type === "response.output_item.done") {
      const item = event.item;
      applyMessagePhaseStopReason(item);
      const slot = getOrCreateSlot(event.output_index, item);
      if (item.type === "reasoning" && slot?.type === "thinking") {
        const summaryText = item.summary?.map((s) => s.text).join("\n\n") || "";
        const contentText2 = item.content?.map((c) => c.text).join("\n\n") || "";
        slot.block.thinking = summaryText || contentText2 || slot.block.thinking;
        slot.block.thinkingSignature = JSON.stringify(item);
        reasoningBlocksById.set(item.id, slot.block);
        stream4.push({
          type: "thinking_end",
          contentIndex: slot.contentIndex,
          content: slot.block.thinking,
          partial: output
        });
        outputSlots.delete(event.output_index);
      } else if (item.type === "message" && slot?.type === "text") {
        slot.block.text = item.content?.map((c) => c.type === "output_text" ? c.text : c.refusal).join("") || "";
        slot.block.textSignature = encodeTextSignatureV1(item.id, item.phase ?? void 0);
        stream4.push({
          type: "text_end",
          contentIndex: slot.contentIndex,
          content: slot.block.text,
          partial: output
        });
        outputSlots.delete(event.output_index);
      } else if (item.type === "function_call" && slot?.type === "toolCall" && slot.input.kind === "json") {
        if (item.arguments)
          slot.input.arguments.replace(item.arguments);
        Object.assign(slot.block, slot.input.arguments.finish());
        if (item.namespace !== void 0)
          slot.block.namespace = item.namespace;
        unfinishedToolCalls.delete(slot.block);
        stream4.push({
          type: "toolcall_end",
          contentIndex: slot.contentIndex,
          toolCall: slot.block,
          partial: output
        });
        outputSlots.delete(event.output_index);
      } else if (item.type === "custom_tool_call" && slot?.type === "toolCall" && slot.input.kind === "custom") {
        pushToolCallDelta(slot, closeCustomInput(slot.block, slot.input, item.input));
        if (item.namespace !== void 0)
          slot.block.namespace = item.namespace;
        unfinishedToolCalls.delete(slot.block);
        stream4.push({
          type: "toolcall_end",
          contentIndex: slot.contentIndex,
          toolCall: slot.block,
          partial: output
        });
        outputSlots.delete(event.output_index);
      }
    } else if (event.type === "response.completed" || event.type === "response.incomplete") {
      finalizeResponse(event.response);
    } else if (event.type === "error") {
      throw new Error(`Error Code ${event.code}: ${event.message}` || "Unknown error");
    } else if (event.type === "response.failed") {
      sawTerminalResponseEvent = true;
      output.rawStopReason = event.response?.status;
      const error = event.response?.error;
      const details = event.response?.incomplete_details;
      const msg = error ? `${error.code || "unknown"}: ${error.message || "no message"}` : details?.reason ? `incomplete: ${details.reason}` : "Unknown error (no error details in response)";
      throw new Error(msg);
    }
  }
  if (!sawTerminalResponseEvent) {
    throw new Error("OpenAI Responses stream ended before a terminal response event");
  }
  if (output.stopReason === "toolUse") {
    for (const toolCall of unfinishedToolCalls) {
      throw new Error(`OpenAI Responses stream completed with an unfinished tool call: ${toolCall.name} (${toolCall.id})`);
    }
  }
}
function appendReasoningRemovals(output, transformations) {
  if (!Array.isArray(transformations))
    return;
  const removals = transformations.filter((transformation) => transformation?.type === "reasoning" && transformation.action === "removed" && transformation.reason !== "turn_boundary");
  if (removals.length === 0)
    return;
  appendAssistantMessageDiagnostic(output, {
    type: "openai_input_transformations",
    timestamp: Date.now(),
    details: {
      transformations: removals.map(({ type, id, action, reason }) => ({ type, id, action, reason }))
    }
  });
}
function customInput(property, initialInput) {
  const buffer = { input: "", started: false, closed: false };
  return {
    kind: "custom",
    property,
    buffer,
    unsent: appendGrammarToolInputJsonDelta(buffer, property, initialInput) ?? ""
  };
}
function appendCustomInput(block, input, delta) {
  return sendCustomInput(block, input, appendGrammarToolInputJsonDelta(input.buffer, input.property, delta));
}
function closeCustomInput(block, input, finalInput) {
  return sendCustomInput(block, input, closeGrammarToolInputJson(input.buffer, input.property, finalInput));
}
function sendCustomInput(block, input, jsonDelta) {
  block.arguments = { [input.property]: input.buffer.input };
  if (input.unsent === "")
    return jsonDelta;
  const sent = input.unsent + (jsonDelta ?? "");
  input.unsent = "";
  return sent;
}
function mapStopReason4(status, incompleteReason) {
  if (!status)
    return { stopReason: "stop" };
  switch (status) {
    case "completed":
      return { stopReason: "stop" };
    case "incomplete":
      if (incompleteReason === "max_output_tokens") {
        return { stopReason: "length" };
      }
      return {
        stopReason: "error",
        errorMessage: incompleteReason ? `Response incomplete: ${incompleteReason}` : "Response incomplete without a provider reason"
      };
    case "failed":
    case "cancelled":
      return { stopReason: "error" };
    // These two are wonky ...
    case "in_progress":
    case "queued":
      return { stopReason: "stop" };
    default: {
      const _exhaustive = status;
      throw new Error(`Unhandled stop reason: ${_exhaustive}`);
    }
  }
}

// node_modules/openkodo-pi-ai/dist/api/openai-responses.js
var OPENAI_TOOL_CALL_PROVIDERS = /* @__PURE__ */ new Set(["openai", "openai-codex", "opencode"]);
var OPENAI_RESPONSES_MIN_OUTPUT_TOKENS = 16;
var CHATGPT_USAGE_URL = "https://chatgpt.com/settings/usage";
var CHATGPT_WORKSPACE_LIMIT_HINT = "You've reached your ChatGPT workspace's usage limit. Ask your workspace admin to increase it at admin.openai.com \u2192 Workspace \u2192 Usage limits.";
var CONFIGURATION_UPDATE_REQUEST_EFFORT = "medium";
function isChatGPTSignIn(model, apiKey) {
  return model.provider === "openai" && model.baseUrl === "https://api.openai.com/v1" && apiKey !== void 0 && !apiKey.startsWith("sk-");
}
function hasHeader3(headers, name2) {
  if (!headers)
    return false;
  const expected = name2.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === expected && value !== null && value.trim().length > 0)
      return true;
  }
  return false;
}
function getClientApiKey2(provider, apiKey, headers) {
  if (apiKey)
    return apiKey;
  if (hasHeader3(headers, "authorization") || hasHeader3(headers, "cf-aig-authorization"))
    return "unused";
  throw new Error(`No API key for provider: ${provider}`);
}
function detectSessionAffinityFormat(model) {
  return model.provider === "openrouter" || model.baseUrl.includes("openrouter.ai") ? "openrouter" : "openai";
}
function resolveCacheRetention3(cacheRetention, env) {
  if (cacheRetention) {
    return cacheRetention;
  }
  if (getProviderEnvValue("PI_CACHE_RETENTION", env) === "long") {
    return "long";
  }
  return "short";
}
function getCompat2(model) {
  return {
    supportsDeveloperRole: model.compat?.supportsDeveloperRole ?? true,
    supportsMidConvoSystemMessages: model.compat?.supportsMidConvoSystemMessages ?? false,
    sessionAffinityFormat: model.compat?.sessionAffinityFormat ?? detectSessionAffinityFormat(model),
    promptCacheKeyMode: model.compat?.promptCacheKeyMode ?? "auto",
    supportsLongCacheRetention: model.compat?.supportsLongCacheRetention ?? true,
    supportsStrictMode: model.compat?.supportsStrictMode ?? false,
    supportsOpenAIGrammarTools: model.compat?.supportsOpenAIGrammarTools ?? false,
    supportsAdditionalTools: model.compat?.supportsAdditionalTools ?? false,
    supportsToolSearch: model.compat?.supportsToolSearch ?? false,
    supportsExplicitPromptCacheMode: model.compat?.supportsExplicitPromptCacheMode ?? false,
    supportsMaxOutputTokens: model.compat?.supportsMaxOutputTokens ?? true,
    supportsMidConvoEffort: model.compat?.supportsMidConvoEffort ?? false
  };
}
function getConfigurationUpdateEffort(model, options, compat) {
  if (!compat.supportsMidConvoEffort || !options?.reasoningEffort || // Sign in with ChatGPT rejects configuration_update items.
  isChatGPTSignIn(model, options.apiKey)) {
    return void 0;
  }
  return model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort;
}
function getPromptCacheRetention(compat, cacheRetention) {
  return cacheRetention === "long" && compat.supportsLongCacheRetention && !compat.supportsExplicitPromptCacheMode ? "24h" : void 0;
}
function getPromptCacheOptions(compat, cacheRetention) {
  if (!compat.supportsExplicitPromptCacheMode)
    return void 0;
  if (cacheRetention === "none")
    return { mode: "explicit" };
  if (cacheRetention === "long" && compat.supportsLongCacheRetention)
    return { ttl: "30m" };
  return void 0;
}
var stream3 = (model, context, options) => {
  const stream4 = new AssistantMessageEventStream();
  const normalizedContext = resolveTranscript(context, getCompat2(model).supportsMidConvoSystemMessages);
  (async () => {
    const compat = getCompat2(model);
    const configurationUpdateEffort = getConfigurationUpdateEffort(model, options, compat);
    const output = {
      role: "assistant",
      content: [],
      api: model.api,
      provider: model.provider,
      model: model.id,
      ...configurationUpdateEffort === void 0 ? {} : { providerThinkingLevel: configurationUpdateEffort },
      usage: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 0,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 }
      },
      stopReason: "pending",
      timestamp: Date.now()
    };
    try {
      const apiKey = getClientApiKey2(model.provider, options?.apiKey, options?.headers);
      const cacheRetention = resolveCacheRetention3(options?.cacheRetention, options?.env);
      const cacheSessionId = cacheRetention === "none" ? void 0 : options?.sessionId;
      const grammarToolInputProperties = createGrammarToolInputProperties(getDeclaredTools(normalizedContext.messages), compat.supportsOpenAIGrammarTools);
      const client = createClient3(model, normalizedContext, apiKey, options?.headers, options?.identity, options?.fetch, cacheSessionId);
      let params = buildParams3(model, normalizedContext, options, compat, grammarToolInputProperties, configurationUpdateEffort);
      const nextParams = await options?.onPayload?.(params, model);
      if (nextParams !== void 0) {
        params = nextParams;
      }
      const requestOptions = {
        ...options?.signal ? { signal: options.signal } : {},
        ...options?.timeoutMs !== void 0 ? { timeout: options.timeoutMs } : {},
        maxRetries: 0
      };
      const { data: openaiStream, response } = await retryProviderRequest(() => client.responses.create(params, requestOptions).withResponse(), {
        maxRetries: options?.maxRetries,
        maxRetryDelayMs: options?.maxRetryDelayMs,
        signal: options?.signal,
        onErrorResponse: (errorResponse) => options?.onResponse?.(errorResponse, model)
      });
      await options?.onResponse?.({ status: response.status, headers: headersToRecord(response.headers) }, model);
      stream4.push({ type: "start", partial: output });
      await processResponsesStream(openaiStream, output, stream4, model, {
        onProviderStreamEvent: options?.onProviderStreamEvent,
        serviceTier: options?.serviceTier,
        grammarToolInputProperties,
        applyServiceTierPricing: (usage, serviceTier) => applyServiceTierPricing(usage, serviceTier, model)
      });
      if (options?.signal?.aborted) {
        throw new Error("Request was aborted");
      }
      if (output.stopReason === "pending") {
        throw new Error("OpenAI Responses stream ended without a stop reason");
      }
      if (output.stopReason === "aborted" || output.stopReason === "error") {
        throw new Error(output.errorMessage || "An unknown error occurred");
      }
      stream4.push({ type: "done", reason: output.stopReason, message: output });
      stream4.end();
    } catch (error) {
      output.stopReason = options?.signal?.aborted ? "aborted" : "error";
      const errorMessage2 = formatProviderError(normalizeProviderError(error), `${model.provider === "openai" ? "OpenAI" : model.provider} API error`);
      if (errorMessage2.includes("subscription_sharing_usage_limit_exceeded")) {
        output.errorMessage = `${errorMessage2}
Check your ChatGPT usage: ${CHATGPT_USAGE_URL}`;
      } else if (errorMessage2.includes("subscription_sharing_workplace_individual_usage_limit_exceeded")) {
        output.errorMessage = `${errorMessage2}
${CHATGPT_WORKSPACE_LIMIT_HINT}`;
      } else {
        output.errorMessage = errorMessage2;
      }
      stream4.push({ type: "error", reason: output.stopReason, error: output });
      stream4.end();
    }
  })();
  return stream4;
};
var streamSimple3 = (model, context, options) => {
  getClientApiKey2(model.provider, options?.apiKey, options?.headers);
  const base = {
    ...buildBaseOptions(model, context, options, options?.apiKey),
    toolChoice: options?.toolChoice
  };
  const clampedReasoning = options?.reasoning ? clampThinkingLevel(model, options.reasoning) : void 0;
  const reasoningEffort = clampedReasoning === "off" ? void 0 : clampedReasoning;
  return stream3(model, context, {
    ...base,
    reasoningEffort
  });
};
function createClient3(model, context, apiKey, optionsHeaders, identity, fetch, sessionId) {
  const compat = getCompat2(model);
  const headers = { ...getIdentityHeaders(model, identity), ...model.headers };
  if (model.provider === "github-copilot") {
    const hasImages = hasCopilotVisionInput(context.messages);
    const copilotHeaders = buildCopilotDynamicHeaders({
      messages: context.messages,
      hasImages
    });
    Object.assign(headers, copilotHeaders);
  }
  if (sessionId) {
    if (compat.sessionAffinityFormat === "openrouter") {
      headers["x-session-id"] = sessionId;
    } else {
      if (compat.sessionAffinityFormat === "openai") {
        headers["session-id"] = sessionId;
      }
      headers["x-client-request-id"] = sessionId;
    }
  }
  if (optionsHeaders) {
    Object.assign(headers, optionsHeaders);
  }
  return new OpenAI2({
    apiKey,
    baseURL: model.baseUrl,
    dangerouslyAllowBrowser: true,
    fetch,
    defaultHeaders: headers
  });
}
function buildParams3(model, context, options, compat, grammarToolInputProperties, configurationUpdateEffort) {
  const { input, requestTools } = prepareResponsesPrompt(model, context, OPENAI_TOOL_CALL_PROVIDERS, {
    grammarToolInputProperties,
    supportsMidConvoSystemMessages: compat.supportsMidConvoSystemMessages,
    supportsAdditionalTools: compat.supportsAdditionalTools,
    supportsToolSearch: compat.supportsToolSearch,
    toolOptions: {
      supportsStrictMode: compat.supportsStrictMode,
      supportsOpenAIGrammarTools: compat.supportsOpenAIGrammarTools
    },
    configurationUpdateEffort
  });
  const cacheRetention = resolveCacheRetention3(options?.cacheRetention, options?.env);
  const sendPromptCacheKey = cacheRetention !== "none" && compat.promptCacheKeyMode !== "disabled";
  const omitUnsupportedFields = isChatGPTSignIn(model, options?.apiKey);
  const params = {
    model: model.id,
    input,
    stream: true,
    prompt_cache_key: sendPromptCacheKey ? clampOpenAIPromptCacheKey(options?.sessionId) : void 0,
    prompt_cache_retention: omitUnsupportedFields ? void 0 : getPromptCacheRetention(compat, cacheRetention),
    prompt_cache_options: omitUnsupportedFields ? void 0 : getPromptCacheOptions(compat, cacheRetention),
    store: false
  };
  if (options?.maxTokens && compat.supportsMaxOutputTokens && !omitUnsupportedFields) {
    params.max_output_tokens = Math.max(options.maxTokens, OPENAI_RESPONSES_MIN_OUTPUT_TOKENS);
  }
  if (options?.temperature !== void 0 && !omitUnsupportedFields) {
    params.temperature = options?.temperature;
  }
  if (options?.serviceTier !== void 0) {
    params.service_tier = options.serviceTier;
  }
  if (requestTools.length > 0)
    params.tools = requestTools;
  if (options?.toolChoice !== void 0) {
    params.tool_choice = options.toolChoice;
  }
  const reasoningEffort = options?.reasoningEffort ?? (options?.reasoningSummary ? "medium" : void 0);
  if (model.reasoning) {
    if (reasoningEffort) {
      const requestedEffort = options?.reasoningEffort ? model.thinkingLevelMap?.[options.reasoningEffort] ?? options.reasoningEffort : reasoningEffort;
      const effort = configurationUpdateEffort === void 0 ? requestedEffort : CONFIGURATION_UPDATE_REQUEST_EFFORT;
      params.reasoning = {
        effort,
        summary: options?.reasoningSummary || "auto"
      };
      params.include = ["reasoning.encrypted_content"];
    } else if (model.provider !== "github-copilot" && model.thinkingLevelMap?.off !== null) {
      params.reasoning = {
        effort: model.thinkingLevelMap?.off ?? "none"
      };
    }
    if (model.provider === "xai")
      params.include = ["reasoning.encrypted_content"];
  }
  const samplingParams = resolveSamplingParams(model, reasoningEffort ?? "off", options?.samplingParams);
  if (samplingParams) {
    Object.assign(params, samplingParams);
  }
  return params;
}
function getServiceTierCostMultiplier(model, serviceTier) {
  switch (serviceTier) {
    case "flex":
      return 0.5;
    case "priority":
    case "fast":
      return model.id === "gpt-5.5" ? 2.5 : 2;
    default:
      return 1;
  }
}
function applyServiceTierPricing(usage, serviceTier, model) {
  const multiplier = getServiceTierCostMultiplier(model, serviceTier);
  if (multiplier === 1)
    return;
  usage.cost.input *= multiplier;
  usage.cost.output *= multiplier;
  usage.cost.cacheRead *= multiplier;
  usage.cost.cacheWrite *= multiplier;
  usage.cost.total = usage.cost.input + usage.cost.output + usage.cost.cacheRead + usage.cost.cacheWrite;
}

// src/catalog.ts
import { LlmError as LlmError2, attributionHeaders } from "@deepseek-ai/dsh-llm";
import { createHash as createHash2, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

// src/usage.ts
var FIVE_HOURS_MS = 5 * 60 * 60 * 1e3;
var SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1e3;
function toCredits(micros4) {
  return Math.round(micros4 / 1e4) / 100;
}
function round2(value) {
  return Math.round(value * 100) / 100;
}
function clampPercent(value) {
  return Math.min(100, Math.max(0, value));
}
function micros3(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function isoTime(value) {
  if (typeof value !== "string") return void 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : void 0;
}
function rollingReset(oldest, spanMs) {
  const start = isoTime(oldest);
  return start === void 0 ? void 0 : new Date(Date.parse(start) + spanMs).toISOString();
}
function spendWindow(usedMicros, capMicros, oldest, spanMs) {
  const used = toCredits(usedMicros);
  const limit = toCredits(capMicros);
  const percent = limit > 0 ? round2(clampPercent(used / limit * 100)) : 0;
  const window = { status: percent >= 100 ? "rate-limited" : "ok", percent, used };
  if (limit > 0) window.limit = limit;
  const resetsAt = rollingReset(oldest, spanMs);
  if (resetsAt !== void 0) window.resetsAt = resetsAt;
  return window;
}
function monthlyWindow(includedMicros, remainingMicros, periodEnd) {
  const included = includedMicros === void 0 ? 0 : toCredits(includedMicros);
  const remaining = toCredits(remainingMicros);
  const window = { status: "ok", percent: 0 };
  if (included > 0) {
    const used = Math.max(0, round2(included - remaining));
    window.percent = round2(clampPercent(used / included * 100));
    window.used = used;
    window.limit = included;
    if (remaining <= 0) window.status = "rate-limited";
  }
  if (periodEnd !== void 0) window.resetsAt = periodEnd;
  return window;
}
function requestWindow(value, oldest5h) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const { model, used, limit } = value;
  if (!Number.isSafeInteger(used) || used < 0 || !Number.isSafeInteger(limit) || limit <= 0) return void 0;
  const window = {
    used,
    limit,
    percent: round2(clampPercent(used / limit * 100))
  };
  if (typeof model === "string" && model.length > 0 && model.length <= 128 && !/[\u0000-\u001f\u007f]/.test(model)) {
    window.model = model;
  }
  const resetsAt = rollingReset(oldest5h, FIVE_HOURS_MS);
  if (resetsAt !== void 0) window.resetsAt = resetsAt;
  return window;
}
function label2(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 64 && !/[\u0000-\u001f\u007f]/.test(value) ? value : void 0;
}
function periodTotals(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  const row = value;
  const requests = capacitor(row.requests);
  const inputTokens = capacitor(row.input_tokens);
  const outputTokens = capacitor(row.output_tokens);
  if (requests === void 0 || inputTokens === void 0 || outputTokens === void 0) return void 0;
  return { requests, inputTokens, outputTokens };
}
function capacitor(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : void 0;
}
function readOpenKodoUsage(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid OpenKodo usage response");
  const row = body;
  const remaining = micros3(row.credits_remaining_micros);
  const cap5h = micros3(row.credits_per_5h_micros);
  const cost5h = micros3(row.cost_5h_micros);
  const cap7d = micros3(row.credits_per_week_micros);
  const cost7d = micros3(row.cost_7d_micros);
  if (remaining === void 0 || cap5h === void 0 || cost5h === void 0 || cap7d === void 0 || cost7d === void 0) {
    throw new Error("OpenKodo usage response is missing window statistics");
  }
  const periodEnd = isoTime(row.period_end);
  const usage = {
    rolling: spendWindow(cost5h, cap5h, row.oldest_5h, FIVE_HOURS_MS),
    weekly: spendWindow(cost7d, cap7d, row.oldest_7d, SEVEN_DAYS_MS),
    monthly: monthlyWindow(micros3(row.credits_included_micros), remaining, periodEnd),
    balance: toCredits(remaining)
  };
  if (periodEnd !== void 0) usage.periodEnd = periodEnd;
  const period = periodTotals(row.usage);
  if (period !== void 0) usage.period = period;
  const plan = label2(row.plan);
  if (plan !== void 0) usage.plan = plan;
  const planCode = label2(row.plan_code);
  if (planCode !== void 0) usage.planCode = planCode;
  const modelWindows = Array.isArray(row.model_windows) ? row.model_windows.map((window) => requestWindow(window, row.oldest_5h)).filter((window) => window !== void 0) : [];
  const requests = requestWindow(row.model_window, row.oldest_5h) ?? modelWindows[0];
  if (requests !== void 0) usage.requests = requests;
  if (modelWindows.length > 0) usage.modelWindows = modelWindows;
  if (Number.isSafeInteger(row.requests_5h) && row.requests_5h >= 0 && Number.isSafeInteger(row.requests_limit_5h) && row.requests_limit_5h > 0) {
    usage.requests5h = { used: row.requests_5h, limit: row.requests_limit_5h };
  }
  return usage;
}

// src/catalog.ts
import { TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
var THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
var NATIVE_THINKING_FLAGS = /* @__PURE__ */ new Set(["deepseek", "zai", "qwen", "qwen-chat-template"]);
var BUDGET_PRESETS = { minimal: 1024, low: 2048, medium: 8192, high: 16384 };
function supportsThinkingBudget(api, compat) {
  const options = compat;
  return api === "anthropic-messages" ? options?.forceAdaptiveThinking !== true : api === "openai-completions" && Boolean(options?.thinkingTokenBudgetField || options?.supportsThinkingTokenBudget);
}
function withModelLimit(model, limits) {
  const limit = limits[modelSettingsKey(model)];
  if (limit == null) return model;
  return {
    ...model,
    contextWindow: limit.contextWindow ?? model.contextWindow,
    maxTokens: limit.maxTokens ?? model.maxTokens,
    reasoningBudgetPresets: limit.thinkingBudgets ?? void 0
  };
}
function reasoningBudgetRange(model) {
  if (!model.reasoning || !model.reasoningBudget) return void 0;
  const max = Math.min(model.reasoningBudget.max, model.maxTokens - 1024);
  return max >= model.reasoningBudget.min ? { min: model.reasoningBudget.min, max } : void 0;
}
function unsupportedThinkingLevels() {
  return Object.fromEntries(THINKING_LEVELS.map((level) => [level, null]));
}
function ignoredBudgetReason(model, tokens, range) {
  const value = Number.isFinite(tokens) ? String(tokens) : "non-numeric";
  if (tokens > MAX_THINKING_BUDGET_TOKENS) {
    return `configured thinking budget ${value} is ignored: it exceeds the ${MAX_THINKING_BUDGET_TOKENS}-token cap`;
  }
  if (range === void 0) {
    return `configured thinking budget ${value} is ignored: model "${model.id}" exposes no usable numeric thinking budget`;
  }
  return `configured thinking budget ${value} is ignored: model "${model.id}" accepts ${range.min}-${range.max} tokens`;
}
function reasoningChoices(model, onWarning) {
  if (!model.reasoning) {
    for (const tokens of new Set(model.reasoningBudgetPresets ?? [])) {
      onWarning?.(`configured thinking budget ${Number.isFinite(tokens) ? String(tokens) : "non-numeric"} is ignored: model "${model.id}" exposes no reasoning controls`);
    }
    return [];
  }
  const range = reasoningBudgetRange(model);
  const valid = (tokens) => range !== void 0 && Number.isSafeInteger(tokens) && tokens >= range.min && tokens <= range.max && tokens <= MAX_THINKING_BUDGET_TOKENS;
  const presets = [];
  for (const tokens of new Set(model.reasoningBudgetPresets ?? [])) {
    if (valid(tokens)) presets.push(tokens);
    else onWarning?.(ignoredBudgetReason(model, tokens, range));
  }
  presets.sort((a, b) => a - b);
  if (range && model.reasoningControl === "budget") {
    const choices = Object.entries(BUDGET_PRESETS).filter(([, tokens]) => valid(tokens)).map(([id, tokens]) => ({ id, tokens }));
    const existing = new Set(choices.map((choice) => choice.tokens));
    for (const tokens of new Set(presets.length > 0 || choices.length > 0 ? presets : [range.min])) {
      if (valid(tokens) && !existing.has(tokens)) {
        choices.push({ id: `budget:${tokens}`, tokens });
        existing.add(tokens);
      }
    }
    const enabled = choices.sort((a, b) => a.tokens - b.tokens).map(({ id, tokens }) => ({ id, name: `${tokens.toLocaleString("en-US")} tokens` }));
    return model.thinkingLevelMap?.off === null ? enabled : [{ id: "off", name: "Off" }, ...enabled];
  }
  return [...getSupportedThinkingLevels(model).map((id) => ({
    id,
    // Keep the durable high ID of the old switch, but describe its actual meaning.
    name: model.reasoningControl === "toggle" && id === "high" ? "On" : `${id.charAt(0).toUpperCase()}${id.slice(1)}`
  })), ...range === void 0 ? [] : presets.map(budgetChoice)];
}
function clampThinkingBudget(range, requested) {
  if (requested === void 0 || !Number.isFinite(requested)) return range.min;
  return Math.min(Math.max(Math.round(requested), range.min), range.max);
}
function reasoningIntent(model, level, onWarning) {
  if (level === void 0) return { kind: "default" };
  if (level === "off") return { kind: "off" };
  const range = reasoningBudgetRange(model);
  if (range && (model.reasoningControl === "budget" || level.startsWith("budget:"))) {
    const requested = level.startsWith("budget:") ? Number(level.slice(7)) : BUDGET_PRESETS[level];
    const usable = requested !== void 0 && Number.isSafeInteger(requested) && requested >= range.min && requested <= range.max;
    const tokens = usable ? requested : clampThinkingBudget(range, requested);
    if (!usable) {
      onWarning?.(`selected thinking budget ${requested === void 0 ? "unavailable" : String(requested)} was clamped to ${tokens} tokens for model "${model.id}"`);
    }
    return { kind: "budget", min: range.min, tokens };
  }
  return model.reasoningControl === "toggle" ? { kind: "on" } : { kind: "effort", level };
}
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : void 0;
}
function withoutKeys(value, keys) {
  const source = object(value);
  if (!source) return value;
  const result = { ...source };
  for (const key of keys) delete result[key];
  return Object.keys(result).length > 0 ? result : void 0;
}
function reasoningRequest(intent) {
  return {
    ...intent.kind === "effort" ? { reasoning: intent.level } : intent.kind === "budget" ? { reasoning: "high", thinkingBudgets: { high: intent.tokens } } : intent.kind === "on" ? { reasoning: "high" } : {},
    onPayload(payload) {
      if (intent.kind === "off" || intent.kind === "effort") return payload;
      const source = object(payload);
      if (!source) return payload;
      const body = { ...source };
      if (intent.kind === "budget") {
        const thinking = object(body.thinking);
        const actual = thinking?.budget_tokens ?? body.thinking_token_budget ?? body.thinking_budget ?? body.thinking_budget_tokens;
        const ceiling = body.max_tokens ?? body.max_completion_tokens;
        if (typeof actual !== "number" || actual < intent.min || typeof ceiling === "number" && actual > ceiling - 1024) {
          throw new LlmError2(`openkodo thinking budget requires at least ${intent.min} tokens of available thinking space`, "INVALID_REQUEST");
        }
      }
      delete body.reasoning_effort;
      body.reasoning = withoutKeys(body.reasoning, ["effort"]);
      body.output_config = withoutKeys(body.output_config, ["effort"]);
      if (intent.kind === "default") {
        delete body.thinking;
        delete body.enable_thinking;
        body.chat_template_kwargs = withoutKeys(body.chat_template_kwargs, ["enable_thinking"]);
      }
      for (const key of ["reasoning", "output_config", "chat_template_kwargs"]) {
        if (body[key] === void 0) delete body[key];
      }
      return body;
    }
  };
}
function record(value) {
  return object(value) ?? {};
}
function positiveInteger(value, field) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) throw new Error(`missing or invalid ${field}`);
  return value;
}
function modelBaseURL(api, baseURL) {
  const base = assertBaseURL(baseURL);
  return api === "anthropic-messages" ? base.replace(/\/v1$/, "") : base;
}
function textToken(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 32 && !/[\u0000-\u001f\u007f]/.test(value);
}
function compatibility(api, family, efforts) {
  if (api === "openai-completions") {
    const format = /deepseek|moonshot|kimi|longcat|meituan/.test(family) ? "deepseek" : /zhipu|\bglm/.test(family) ? "zai" : /qwen|alibaba/.test(family) ? "qwen" : "openai";
    return {
      supportsStore: false,
      supportsDeveloperRole: false,
      maxTokensField: "max_tokens",
      supportsReasoningEffort: efforts.length > 0,
      supportsStrictMode: false,
      supportsMidConvoSystemMessages: false,
      supportsMidConvoToolAdditions: false,
      requiresReasoningContentOnAssistantMessages: format === "deepseek",
      thinkingFormat: format
    };
  }
  if (api === "openai-responses") return {
    sessionAffinityFormat: "openai-nosession",
    supportsStrictMode: false,
    supportsMidConvoSystemMessages: false,
    supportsAdditionalTools: false
  };
  if (api === "anthropic-messages") return {
    // OpenKodo serves current Claude models, whose thinking is adaptive: an
    // effort level selects it, and only a model without declared efforts falls
    // back to the numeric budget.
    forceAdaptiveThinking: efforts.length > 0,
    // Claude 5 rejects a sampling temperature; other vendors on this protocol keep it.
    supportsTemperature: !/claude/.test(family),
    supportsStrictTools: false,
    supportsMidConvoSystemMessages: false,
    supportsMidConvoToolChanges: false,
    .../qwen|alibaba/.test(family) ? { allowEmptySignature: true } : {}
  };
  return void 0;
}
function reasoningControls(api, efforts, capable, compat) {
  const map = unsupportedThinkingLevels();
  if (!capable) return { reasoning: false, thinkingLevelMap: map };
  for (const value of efforts) {
    const level = value === "none" ? "off" : value;
    if (THINKING_LEVELS.includes(level)) map[level] = String(value);
  }
  const format = compat?.thinkingFormat;
  const native = api === "anthropic-messages" || NATIVE_THINKING_FLAGS.has(format ?? "");
  const tokenBudget = efforts.length === 0 && supportsThinkingBudget(api, compat);
  if (efforts.length === 0 && native) map.high = "high";
  if (efforts.length === 0 && native && map.off === null) delete map.off;
  return {
    reasoning: true,
    thinkingLevelMap: map,
    reasoningControl: efforts.length > 0 ? "effort" : native ? "toggle" : "effort",
    ...tokenBudget ? { reasoningBudget: { min: 1024, max: Number.MAX_SAFE_INTEGER } } : {}
  };
}
function listingRows(body, onInvalidRows) {
  const data = record(body).data;
  if (!Array.isArray(data)) throw new Error('the model listing has no "data" array');
  const rows = [], invalid = [];
  for (const [index, entry] of data.entries()) {
    const row = record(entry);
    if (typeof row.id === "string" && row.id.trim().length > 0) rows.push(row);
    else invalid.push(index + 1);
  }
  if (data.length > 0 && rows.length === 0) throw new Error("the nonempty model listing has no valid model ids");
  if (invalid.length > 0) onInvalidRows?.(`Model listing ignored ${invalid.length} of ${data.length} rows with invalid model ids (rows ${invalid.slice(0, 8).join(", ")}${invalid.length > 8 ? ", \u2026" : ""}); the listing may be incomplete`);
  return rows;
}
function readLiveModelIds(body, onInvalidRows) {
  return [...new Set(listingRows(body, onInvalidRows).map((row) => row.id))];
}
function readPublicRows(body) {
  const models = record(body).models;
  if (!Array.isArray(models)) throw new Error('the public model catalog has no "models" array');
  const rows = /* @__PURE__ */ new Map();
  for (const entry of models) {
    const row = record(entry);
    if (!row) continue;
    const id = typeof row.code === "string" && row.code ? row.code : typeof row.id === "string" && row.id ? row.id : void 0;
    if (id === void 0 || rows.has(id)) continue;
    rows.set(id, row);
  }
  return rows;
}
function isServablePublicRow(row) {
  return row.kind === "chat" && row.is_active !== false && row.coming_soon !== true;
}
function protocolOf(id, publicRow, overrides) {
  const override = overrides?.[id];
  if (override !== void 0 && isKodoProtocol(override)) return override;
  if (publicRow?.provider === "anthropic") return "anthropic-messages";
  return "openai-completions";
}
function capabilityList(row) {
  const capabilities = row?.capabilities;
  return Array.isArray(capabilities) ? capabilities.filter((item) => typeof item === "string" && item.length <= 64) : [];
}
function readKodoDirectory(accountBody, publicBody, baseURL, modelProtocols, accountAvailable = true) {
  const models = /* @__PURE__ */ new Map(), details = /* @__PURE__ */ new Map(), errors = /* @__PURE__ */ new Map();
  let warning;
  const publicRows = publicBody === void 0 ? /* @__PURE__ */ new Map() : readPublicRows(publicBody);
  const descriptors = /* @__PURE__ */ new Map();
  if (accountAvailable && accountBody !== void 0) {
    for (const row of listingRows(accountBody, (value) => {
      warning = value;
    })) {
      if (!descriptors.has(row.id)) descriptors.set(row.id, row);
    }
  }
  const ids = accountAvailable && accountBody !== void 0 ? [...descriptors.keys()] : [...publicRows.keys()].filter((id) => isServablePublicRow(publicRows.get(id)));
  for (const id of ids) {
    const descriptor = descriptors.get(id);
    const publicRow = publicRows.get(id);
    if (publicRow !== void 0 && !isServablePublicRow(publicRow)) continue;
    try {
      const capabilities = capabilityList(publicRow);
      const planCodes = Array.isArray(publicRow?.plan_codes) ? publicRow.plan_codes.filter(isKodoPlanCode) : [];
      const family = [publicRow?.family, publicRow?.upstream_model].filter((value) => typeof value === "string").join(" ").toLowerCase();
      const protocol = protocolOf(id, publicRow, modelProtocols);
      const api = protocol;
      const contextWindow = positiveInteger(descriptor?.context_length ?? publicRow?.context_window, "context window");
      const maxTokens = positiveInteger(descriptor?.max_output_tokens ?? descriptor?.max_completion_tokens ?? publicRow?.max_output, "output limit");
      const declared = normalizeInputModalities(record(descriptor?.architecture).input_modalities);
      const modalities = declared ?? (capabilities.includes("vision") ? ["text", "image"] : ["text"]);
      if (!modalities.includes("text")) throw new Error("missing text input modality");
      const descriptorEfforts = Array.isArray(descriptor?.reasoning_efforts) ? descriptor.reasoning_efforts : Array.isArray(record(descriptor?.reasoning).efforts) ? record(descriptor?.reasoning).efforts : void 0;
      const efforts = descriptorEfforts === void 0 ? [] : descriptorEfforts.filter(textToken);
      const capable = descriptorEfforts === void 0 ? capabilities.includes("reasoning") : efforts.length > 0;
      const compat = compatibility(api, family, efforts);
      const controls = reasoningControls(api, efforts, capable, compat);
      const chatCompat = api === "openai-responses" ? compatibility("openai-completions", family, efforts) : void 0;
      if (controls.reasoningBudget && controls.reasoningBudget.max < controls.reasoningBudget.min) throw new Error("invalid reasoning budget range");
      const price = publicRow === void 0 ? void 0 : readModelCost(publicRow);
      const created = typeof publicRow?.created_at === "string" ? publicRow.created_at.slice(0, 10) : void 0;
      models.set(id, {
        id,
        name: typeof descriptor?.name === "string" && descriptor.name.length > 0 ? descriptor.name : typeof publicRow?.name === "string" && publicRow.name.length > 0 ? publicRow.name : id,
        provider: SDK_PROVIDER_ID,
        api,
        baseUrl: modelBaseURL(api, baseURL),
        compat,
        ...controls,
        ...chatCompat ? { chatFallback: { compat: chatCompat, ...reasoningControls("openai-completions", efforts, capable, chatCompat) } } : {},
        input: modalities.filter((modality) => modality === "text" || modality === "image"),
        contextWindow,
        maxTokens,
        cost: price === void 0 ? { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } : {
          input: price.input,
          output: price.output,
          cacheRead: price.cacheRead,
          cacheWrite: price.cacheWrite,
          ...price.tiers === void 0 ? {} : { tiers: price.tiers.map((tier) => ({ ...tier })) }
        }
      });
      details.set(id, {
        ...validReleaseDate(created) ? { releaseDate: created } : {},
        ...modalities === void 0 ? {} : { inputModalities: modalities },
        ...efforts.length > 0 ? { reasoningEfforts: efforts } : {},
        ...price === void 0 ? {} : { price },
        ...typeof publicRow?.family === "string" && publicRow.family.length > 0 && publicRow.family.length <= 64 ? { family: publicRow.family } : {},
        ...publicRow?.wallet_only === true ? { walletOnly: true } : {},
        ...planCodes.length > 0 ? { planCodes } : {},
        ...capabilities.length > 0 ? { capabilities } : {},
        protocol
      });
    } catch (error) {
      errors.set(id, error instanceof Error ? error.message : String(error));
    }
  }
  return { models, details, errors, ...warning === void 0 ? {} : { warning } };
}
var MODEL_LISTING_MAX_BYTES = 16 * 1024 * 1024;
var CACHE_MAX_BYTES = MODEL_LISTING_MAX_BYTES + 4096;
var FETCH_TIMEOUT_MS = 3e4;
var STALE_WHILE_REVALIDATE_MS = 5 * 6e4;
var USAGE_PROBE_MAX_BYTES = 1024 * 1024;
function catalogCachePath(source, accountRef = "") {
  const home = process.env.DSH_HOME?.trim() || join(homedir(), ".dsh");
  const suffix = source === "account" ? `.${createHash2("sha256").update(accountRef || "default").digest("hex").slice(0, 16)}` : "";
  return resolve(home, "cache", "dsh-openkodo", `${source}${suffix}.models.json`);
}
function catalogETag(value) {
  return typeof value === "string" && value.length <= 1024 && /^(W\/)?"[\x21\x23-\x7e\x80-\xff]*"$/.test(value) ? value : void 0;
}
async function readCatalogCache(path, sourceURL) {
  try {
    const info = await stat(path);
    if (!info.isFile() || info.size > CACHE_MAX_BYTES) return void 0;
    const chunks = [];
    let size = 0;
    for await (const chunk of createReadStream(path)) {
      size += chunk.length;
      if (size > CACHE_MAX_BYTES) return void 0;
      chunks.push(chunk);
    }
    const value = record(JSON.parse(Buffer.concat(chunks, size).toString("utf8")));
    if (value.version !== 1 || value.sourceURL !== sourceURL || typeof value.savedAtMs !== "number" || !Number.isSafeInteger(value.savedAtMs) || value.savedAtMs < 0 || value.savedAtMs > Date.now() || value.etag !== void 0 && catalogETag(value.etag) === void 0) return void 0;
    return { body: value.body, savedAtMs: value.savedAtMs, etag: catalogETag(value.etag) };
  } catch {
    return void 0;
  }
}
async function writeCatalogCache(path, sourceURL, value) {
  const temporary = `${path}.tmp-${process.pid}-${randomUUID()}`;
  try {
    const content = JSON.stringify({ version: 1, sourceURL, ...value });
    if (Buffer.byteLength(content) > CACHE_MAX_BYTES) return false;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temporary, content, { flag: "wx", mode: 384 });
    await rename(temporary, path);
    return true;
  } catch {
    return false;
  } finally {
    await rm(temporary, { force: true }).catch(() => {
    });
  }
}
function waitForSnapshot(pending, signal) {
  if (!signal) return pending;
  return new Promise((resolve2, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(new LlmError2("openkodo catalog request aborted by caller", "ABORTED", { cause: signal.reason }));
    };
    pending.then((value) => {
      signal.removeEventListener("abort", abort);
      resolve2(value);
    }, (error) => {
      signal.removeEventListener("abort", abort);
      reject(error);
    });
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
}
function buildProvider(baseURL, models) {
  const apis = new Set(models.map((model) => model.api));
  const api = { "openai-completions": openai_completions_exports };
  if (apis.has("anthropic-messages")) api["anthropic-messages"] = anthropic_messages_exports;
  if (apis.has("openai-responses")) api["openai-responses"] = openai_responses_exports;
  return createProvider({
    id: SDK_PROVIDER_ID,
    name: DISPLAY_NAME,
    baseUrl: baseURL,
    auth: { apiKey: { name: "OpenKodo API key", resolve: () => Promise.resolve({ auth: {}, source: "OpenKodo API key" }) } },
    models: [...models],
    api
  });
}
function unusableReason(source, body) {
  try {
    if (source === "account") readLiveModelIds(body);
    else readPublicRows(body);
    return void 0;
  } catch (error) {
    return error instanceof Error ? error.message : "invalid data";
  }
}
var OpenKodoCatalog = class {
  constructor(baseURL, options) {
    this.options = options;
    this.baseURL = assertBaseURL(baseURL);
    this.urls = { account: `${this.baseURL}/models`, public: `${this.baseURL.replace(/\/v1$/, "")}/api/public/models` };
    this.paths = { account: catalogCachePath("account", options.accountRef), public: catalogCachePath("public") };
  }
  served;
  pending;
  initialized;
  startupCache;
  refreshAtMs = 0;
  failures = 0;
  baseURL;
  urls;
  paths;
  sources = { account: {}, public: {} };
  /**
   * The last snapshot already discovered, without touching the network.
   *
   * A request path that needs one model's tariff must not start a catalog
   * refresh to get it, so this answers from the snapshot in hand and from the
   * startup cache the restore path loaded.
   * @returns the snapshot, or undefined before the first discovery settles.
   */
  current() {
    return this.served ?? this.startupCache;
  }
  async snapshot(force = false, signal) {
    if (signal?.aborted) throw new LlmError2("openkodo catalog request aborted by caller", "ABORTED", { cause: signal.reason });
    await waitForSnapshot((this.initialized ??= this.restore()).then(() => this.served ?? this.empty()), signal);
    if (!force && this.served && Date.now() < this.refreshAtMs) return this.served;
    const background = !force && this.startupCache !== void 0 && this.served === this.startupCache;
    const pending = this.pending ??= this.refresh(!force && this.served !== void 0).finally(() => {
      this.pending = void 0;
      this.startupCache = void 0;
    });
    void pending.catch(() => {
    });
    return background ? this.served : waitForSnapshot(pending, signal);
  }
  empty() {
    return {
      details: /* @__PURE__ */ new Map(),
      models: /* @__PURE__ */ new Map(),
      unavailable: /* @__PURE__ */ new Map(),
      provider: buildProvider(this.baseURL, []),
      live: false,
      fetchedAtMs: Date.now(),
      sources: { account: {}, public: {} }
    };
  }
  build(directory, live, updatedAtMs, sources, failure) {
    return {
      details: directory.details,
      models: directory.models,
      unavailable: directory.errors,
      provider: buildProvider(this.baseURL, [...directory.models.values()]),
      live,
      fetchedAtMs: Date.now(),
      sources,
      ...updatedAtMs === void 0 ? {} : { updatedAtMs },
      ...failure === void 0 ? {} : { failure },
      ...directory.warning === void 0 ? {} : { warning: directory.warning }
    };
  }
  async restore() {
    const [account, publicSource] = await Promise.all([
      readCatalogCache(this.paths.account, this.urls.account),
      readCatalogCache(this.paths.public, this.urls.public)
    ]);
    const usableAccount = account !== void 0 && unusableReason("account", account.body) === void 0 ? account : void 0;
    const usablePublic = publicSource !== void 0 && unusableReason("public", publicSource.body) === void 0 ? publicSource : void 0;
    if (usableAccount) this.sources.account.cached = usableAccount;
    if (usablePublic) this.sources.public.cached = usablePublic;
    if (!usableAccount && !usablePublic) return;
    try {
      const directory = readKodoDirectory(usableAccount?.body, usablePublic?.body, this.baseURL, this.options.modelProtocols, usableAccount !== void 0);
      const updatedAtMs = Math.min(...[usableAccount?.savedAtMs, usablePublic?.savedAtMs].filter((value) => value !== void 0));
      const sources = {
        account: { ...usableAccount === void 0 ? {} : { updatedAt: usableAccount.savedAtMs } },
        public: { ...usablePublic === void 0 ? {} : { updatedAt: usablePublic.savedAtMs } }
      };
      this.served = this.build(directory, false, updatedAtMs, sources);
      this.startupCache = this.served;
    } catch {
    }
  }
  /** Refresh one source, retaining its last verified document on failure. */
  async refreshSource(source, apiKey) {
    const url = this.urls[source];
    const state = this.sources[source];
    const revalidate = state.cached?.etag !== void 0 && (source !== "account" || state.validatorKey === apiKey);
    try {
      const { response, body } = await fetchJsonResponse(url, {
        method: "GET",
        cache: "no-cache",
        headers: {
          ...attributionHeaders(),
          accept: "application/json",
          ...source === "account" && apiKey ? { authorization: `Bearer ${apiKey}` } : {},
          ...revalidate ? { "if-none-match": state.cached.etag } : {}
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        // Discovery must not be steered elsewhere: a redirect to loopback or a
        // metadata address is a failure, not a source.
        redirect: "error"
      }, MODEL_LISTING_MAX_BYTES, "gzip", this.options.fetcher);
      const notModified = response.status === 304 && state.cached !== void 0;
      if (!notModified && !response.ok) throw new LlmError2(`HTTP ${response.status}`, "DISCOVERY_FAILED");
      const document = notModified ? state.cached.body : body;
      const unusable = unusableReason(source, document);
      if (unusable !== void 0) {
        throw new LlmError2(`invalid model listing: ${unusable}`, "DISCOVERY_FAILED");
      }
      state.cached = {
        body: document,
        savedAtMs: Date.now(),
        etag: catalogETag(response.headers.get("etag")) ?? (notModified ? state.cached?.etag : void 0)
      };
      await writeCatalogCache(this.paths[source], url, state.cached);
      if (source === "account") state.validatorKey = apiKey;
      return { ok: true };
    } catch (error) {
      const detail = error instanceof LlmError2 ? error.message : error instanceof SyntaxError ? "invalid JSON response" : error instanceof RangeError ? `response exceeds the ${MODEL_LISTING_MAX_BYTES} byte limit` : transportFailure(error);
      return { ok: false, error: new LlmError2(`could not refresh ${diagnosticURL(url)}: ${detail}`, "DISCOVERY_FAILED", { cause: error }) };
    }
  }
  /** Resolve the active account's key under the same deadline as the listing read. */
  async accountKey() {
    const resolve2 = this.options.resolveApiKey;
    if (resolve2 === void 0) return void 0;
    return await waitWithSignal(() => resolve2(), AbortSignal.timeout(FETCH_TIMEOUT_MS));
  }
  async refresh(notify) {
    let snapshot;
    try {
      let apiKey;
      let accountFailure;
      if (this.options.resolveApiKey === void 0) {
        accountFailure = new LlmError2(`could not refresh ${diagnosticURL(this.urls.account)}: no credential is available for the authenticated model listing`, "DISCOVERY_FAILED");
      } else {
        try {
          apiKey = await this.accountKey();
        } catch (error) {
          accountFailure = new LlmError2(`could not refresh ${diagnosticURL(this.urls.account)}: ${transportFailure(error)}`, "DISCOVERY_FAILED", { cause: error });
        }
      }
      const account = accountFailure === void 0 ? await this.refreshSource("account", apiKey) : { ok: false, error: accountFailure };
      const publicSource = await this.refreshSource("public");
      const accountBody = this.sources.account.cached?.body;
      const publicBody = this.sources.public.cached?.body;
      let directory;
      try {
        directory = readKodoDirectory(accountBody, publicBody, this.baseURL, this.options.modelProtocols, accountBody !== void 0);
      } catch (error) {
        throw new LlmError2(`invalid model listing: ${error instanceof Error ? error.message : "invalid data"}`, "DISCOVERY_FAILED", { cause: error });
      }
      const live = account.ok || publicSource.ok;
      const failures = [
        ...account.ok ? [] : [{ url: this.urls.account, error: account.error }],
        ...publicSource.ok ? [] : [{ url: this.urls.public, error: publicSource.error }]
      ];
      const sources = {
        account: {
          ...this.sources.account.cached === void 0 ? {} : { updatedAt: this.sources.account.cached.savedAtMs },
          ...account.ok ? {} : { error: account.error.message },
          ...directory.warning === void 0 ? {} : { warning: directory.warning }
        },
        public: {
          ...this.sources.public.cached === void 0 ? {} : { updatedAt: this.sources.public.cached.savedAtMs },
          ...publicSource.ok ? {} : { error: publicSource.error.message }
        }
      };
      const updatedAtMs = [
        accountBody === void 0 ? void 0 : this.sources.account.cached?.savedAtMs,
        publicBody === void 0 ? void 0 : this.sources.public.cached?.savedAtMs
      ].filter((value) => value !== void 0);
      snapshot = this.build(
        directory,
        live,
        updatedAtMs.length > 0 ? Math.min(...updatedAtMs) : void 0,
        sources,
        failures.length > 0 ? failures[0].error : void 0
      );
      this.failures = live ? 0 : Math.min(this.failures + 1, 5);
      for (const failure of failures) {
        try {
          this.options.onFallback?.({ url: diagnosticURL(failure.url), error: failure.error, kept: snapshot.models.size });
        } catch {
        }
      }
    } catch (error) {
      const failure = error instanceof LlmError2 ? error : new LlmError2(`could not refresh ${diagnosticURL(this.urls.account)}: ${transportFailure(error)}`, "DISCOVERY_FAILED", { cause: error });
      snapshot = { ...this.served ?? this.empty(), live: false, failure, fetchedAtMs: Date.now() };
      this.failures = Math.min(this.failures + 1, 5);
      try {
        this.options.onFallback?.({ url: diagnosticURL(this.urls.account), error: failure, kept: snapshot.models.size });
      } catch {
      }
    }
    this.served = snapshot;
    this.refreshAtMs = snapshot.fetchedAtMs + (this.failures === 0 ? this.options.refreshMs : Math.min(this.options.refreshMs, 5e3 * 2 ** (this.failures - 1), 6e4));
    try {
      if (snapshot.warning && snapshot.live) this.options.onWarning?.(snapshot.warning);
      if (snapshot.unavailable.size) this.options.onOmitted?.([...snapshot.unavailable.keys()]);
      if (notify) this.options.onRefresh?.();
    } catch {
    }
    return snapshot;
  }
  async forModel(id, signal) {
    if (signal?.aborted) throw new LlmError2("openkodo catalog request aborted by caller", "ABORTED", { cause: signal.reason });
    const cached = this.served;
    if (cached?.models.has(id) && cached.updatedAtMs !== void 0 && Date.now() < cached.updatedAtMs + this.options.refreshMs + STALE_WHILE_REVALIDATE_MS) {
      void this.snapshot().catch(() => {
      });
      return cached;
    }
    let snapshot = await this.snapshot(false, signal);
    if (!snapshot.models.has(id) && (snapshot === cached || this.pending !== void 0) || this.pending !== void 0 && snapshot.updatedAtMs !== void 0 && Date.now() >= snapshot.updatedAtMs + this.options.refreshMs + STALE_WHILE_REVALIDATE_MS) {
      snapshot = await this.snapshot(true, signal);
    }
    if (snapshot.unavailable.has(id)) {
      throw new LlmError2(
        `openkodo model "${id}" is advertised but cannot be configured: ${snapshot.unavailable.get(id)}; refresh the model list to retry`,
        "INVALID_CATALOG"
      );
    }
    if (!snapshot.models.has(id) && !snapshot.live) throw listingError(snapshot);
    return snapshot;
  }
};
function listingError(snapshot) {
  return new LlmError2(`llm-openkodo: ${snapshot.failure instanceof Error ? snapshot.failure.message : "the live model listing is unreachable"}; refresh the model list to retry`, "DISCOVERY_FAILED", { cause: snapshot.failure });
}
function catalogKodoModel(snapshot, model) {
  return {
    id: model.id,
    name: model.name,
    contextWindow: model.contextWindow,
    maxTokens: model.maxTokens,
    ...snapshot.details.get(model.id)
  };
}
function describeCatalog(snapshot, refusals = /* @__PURE__ */ new Map(), limits) {
  return sortModels([
    ...[...snapshot.models.values()].map((model) => {
      const budget = reasoningBudgetRange(model);
      const choices = limits && reasoningChoices(withModelLimit(model, limits));
      const refusal = refusals.get(model.id);
      return {
        ...catalogKodoModel(snapshot, model),
        ...budget === void 0 ? {} : { reasoningBudget: budget },
        ...choices?.length ? { reasoningChoices: choices } : {},
        // A model the gateway advertises but answers 503 for stays listed: the
        // reader can see why it fails instead of guessing from a raw error.
        ...refusal === void 0 ? {} : { unavailable: refusal }
      };
    }),
    ...[...snapshot.unavailable.keys()].map((id) => ({ id, name: id, configurationMissing: true }))
  ]);
}
async function discoverCatalogModels(catalog, signal) {
  const snapshot = await catalog.snapshot(true, signal);
  if (!snapshot.live) throw listingError(snapshot);
  return describeCatalog(snapshot).map(({ id, name: name2, contextWindow, maxTokens, inputModalities }) => ({
    id,
    name: snapshot.unavailable.has(id) ? `${id} (configuration unavailable: ${snapshot.unavailable.get(id)})` : name2,
    contextWindow,
    maxTokens,
    ...inputModalities === void 0 ? {} : { inputModalities: inputModalities.filter((modality) => modality === "text" || modality === "image") }
  }));
}
async function discoverSettingsModels(catalog, refusals, limits = {}) {
  const snapshot = await catalog.snapshot(true);
  const errors = [snapshot.sources.account.error, snapshot.sources.public.error].filter((error) => error !== void 0);
  return {
    models: describeCatalog(snapshot, refusals, limits),
    stale: errors.length > 0,
    sources: snapshot.sources,
    ...errors.length > 0 ? { error: errors.join("; ") } : {}
  };
}
var KodoCatalogManager = class {
  constructor(options) {
    this.options = options;
  }
  current;
  forConfig(config) {
    const baseURL = assertBaseURL(config.baseURL);
    const accountRef = config.apiKeyEnv || "";
    const key = JSON.stringify([baseURL, config.refreshMinutes, assertProxyURL(config.proxyURL), config.modelProtocols ?? {}, accountRef]);
    if (this.current?.key !== key) {
      const catalog = new OpenKodoCatalog(baseURL, {
        refreshMs: config.refreshMinutes * 6e4,
        modelProtocols: config.modelProtocols,
        accountRef,
        ...this.options.resolveApiKey === void 0 ? {} : { resolveApiKey: () => this.options.resolveApiKey(config) },
        onFallback: this.options.onFallback,
        onOmitted: this.options.onOmitted,
        onRefresh: () => {
          if (this.current?.catalog === catalog) this.options.onRefresh?.();
        },
        onWarning: this.options.onWarning,
        fetcher: this.options.transport.forProxy(config.proxyURL)
      });
      this.current = { key, catalog };
    }
    return this.current.catalog;
  }
};
var PROBE_TIMEOUT_MS = 1e4;
async function probeEndpoint(rawBaseURL, path, apiKey, fetcher, maxBytes, read) {
  const started = Date.now();
  let baseURL;
  try {
    baseURL = assertBaseURL(rawBaseURL);
  } catch (error) {
    return { ok: false, latencyMs: 0, error: error instanceof Error ? error.message : String(error) };
  }
  const url = path(baseURL);
  const safeUrl = diagnosticURL(url);
  try {
    const { response, body } = await fetchJsonResponse(url, {
      method: "GET",
      cache: "no-cache",
      headers: { ...attributionHeaders(), accept: "application/json", ...apiKey ? { authorization: `Bearer ${apiKey}` } : {} },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      redirect: "error"
    }, maxBytes, "gzip", fetcher);
    const latencyMs = Math.max(0, Date.now() - started);
    if (!response.ok) {
      return { ok: false, url: safeUrl, status: response.status, latencyMs, error: `HTTP ${response.status}` };
    }
    const parsed = read(body);
    if ("error" in parsed) return { ok: false, url: safeUrl, status: response.status, latencyMs, error: parsed.error };
    return { ok: true, url: safeUrl, status: response.status, latencyMs, ...parsed.modelCount === void 0 ? {} : { modelCount: parsed.modelCount } };
  } catch (error) {
    const latencyMs = Math.max(0, Date.now() - started);
    const detail = error instanceof LlmError2 ? error.message : error instanceof SyntaxError ? "invalid JSON response" : error instanceof RangeError ? `response exceeds the ${maxBytes} byte limit` : transportFailure(error);
    return { ok: false, url: safeUrl, latencyMs, error: detail };
  }
}
function probeKodoModelsEndpoint(rawBaseURL, apiKey, fetcher) {
  return probeEndpoint(rawBaseURL, (base) => `${base}/models`, apiKey, fetcher, MODEL_LISTING_MAX_BYTES, (body) => {
    try {
      return { modelCount: readLiveModelIds(body).length };
    } catch (error) {
      return { error: `invalid model listing: ${error instanceof Error ? error.message : "invalid data"}` };
    }
  });
}
function probeKodoUsageEndpoint(rawBaseURL, apiKey, fetcher) {
  return probeEndpoint(
    rawBaseURL,
    (base) => `${base.replace(/\/v1$/, "")}/api/plugin/usage`,
    apiKey,
    fetcher,
    USAGE_PROBE_MAX_BYTES,
    (body) => {
      try {
        readOpenKodoUsage(body);
        return {};
      } catch (error) {
        return { error: `invalid usage response: ${error instanceof Error ? error.message : "invalid data"}` };
      }
    }
  );
}
var KodoModelsService = class extends TypertRemoteService {
  constructor(ctx, options) {
    super(ctx, "openkodoModels");
    this.options = options;
  }
  async read() {
    try {
      return await discoverSettingsModels(this.options.catalog(), this.options.unavailable?.(), this.options.config?.().modelLimits);
    } finally {
      this.options.onRefresh?.();
    }
  }
  async probe(input = {}) {
    const live = this.options.config?.();
    const rawProxy = input.proxyURL !== void 0 ? input.proxyURL.trim() : live?.proxyURL ?? "";
    let fetcher;
    try {
      const proxy = assertProxyURL(rawProxy);
      fetcher = this.options.transport?.forProxy(proxy);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { models: { ok: false, latencyMs: 0, error: message }, usage: { ok: false, latencyMs: 0, error: message } };
    }
    const baseURL = input.baseURL?.trim() || live?.baseURL || DEFAULT_BASE_URL;
    let apiKey;
    try {
      apiKey = await this.options.resolveApiKey?.({ ...live ?? {}, baseURL });
    } catch {
      apiKey = void 0;
    }
    const [models, usage] = await Promise.all([
      probeKodoModelsEndpoint(baseURL, apiKey, fetcher),
      probeKodoUsageEndpoint(baseURL, apiKey, fetcher)
    ]);
    return { models, usage };
  }
};

// src/adapter.ts
import { createHash as createHash3, randomUUID as randomUUID3 } from "node:crypto";

// src/accounts.ts
import { credentialRef } from "@deepseek-ai/dsh-credentials";
import { TypertRemoteService as TypertRemoteService2, RemoteError } from "@deepseek-ai/dsh-typert-protocol";
import { randomUUID as randomUUID2 } from "node:crypto";
import { attributionHeaders as attributionHeaders2 } from "@deepseek-ai/dsh-llm";

// src/session-usage.ts
function count(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}
function summarizeSessionUsage(sessionId, events) {
  const totals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  const turns = [];
  for (const event of events) {
    if (event.type !== "assistant/message") continue;
    const { message, usage } = event.data;
    if (message?.source?.provider !== PROVIDER_ID || !usage) continue;
    const turn = {
      model: message.source.model,
      inputTokens: count(usage.inputTokens),
      outputTokens: count(usage.outputTokens),
      cacheReadTokens: count(usage.cacheReadTokens),
      cacheWriteTokens: count(usage.cacheWriteTokens)
    };
    totals.inputTokens += turn.inputTokens;
    totals.outputTokens += turn.outputTokens;
    totals.cacheReadTokens += turn.cacheReadTokens;
    totals.cacheWriteTokens += turn.cacheWriteTokens;
    turns.push(turn);
  }
  return { sessionId, requests: turns.length, ...totals, turns };
}

// src/accounts.ts
import { setTimeout as delay2 } from "node:timers/promises";
function accountSettingsRow(settings) {
  const rows = settings.describe();
  return rows.find((row) => row.ns === PROFILE_ENTRY_ID);
}
function accountFallback(outcome) {
  if (outcome.emitted || outcome.totalTokens > 0 || outcome.aborted || !outcome.hasNext) return void 0;
  switch (outcome.failure?.code) {
    case "RATE_LIMIT":
      return "rate-limit";
    case "QUOTA":
      return "quota";
    case "AUTH":
    case "MISSING_CREDENTIAL":
    case "INVALID_CREDENTIAL":
      return "credential";
    default:
      return void 0;
  }
}
var REJECTED_KEY_TTL_MS = 5 * 6e4;
var DEFAULT_RATE_LIMIT_KEY_TTL_MS = 15e3;
var MIN_RATE_LIMIT_KEY_TTL_MS = 1e3;
function isGatewayKeyRejection(failure) {
  return ["INVALID_CREDENTIAL", "AUTH", "RATE_LIMIT", "QUOTA"].includes(failure.code);
}
function gatewayKeyRejectionTtlMs(failure) {
  if (!isGatewayKeyRejection(failure)) return void 0;
  if (failure.code === "RATE_LIMIT") {
    const raw = failure.providerRetryAfterMs;
    const delay3 = typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? Math.ceil(raw) : DEFAULT_RATE_LIMIT_KEY_TTL_MS;
    return Math.min(Math.max(delay3, MIN_RATE_LIMIT_KEY_TTL_MS), REJECTED_KEY_TTL_MS);
  }
  return REJECTED_KEY_TTL_MS;
}
function accountIdentity(config) {
  return JSON.stringify([config.enabled, accountRefOf(config), config.accounts, config.autoSwitch, config.baseURL, config.proxyURL]);
}
function syncedPlanPatch(accounts, previousPlan) {
  const nextPlan = accounts[0]?.plan ?? (previousPlan && previousPlan !== DEFAULT_KODO_PLAN ? DEFAULT_KODO_PLAN : void 0);
  return nextPlan ? { kodoPlan: nextPlan } : {};
}
function ownsAccountCredential(account) {
  return /^[a-f0-9]{32}$/.test(account.id) && account.apiKeyEnv === ACCOUNT_REF_PREFIX + account.id.toUpperCase();
}
var KodoAccountManager = class {
  constructor(config, logger) {
    this.config = config;
    this.logger = logger;
  }
  connection;
  queue = Promise.resolve();
  generation = 0;
  signature = "";
  credentialGeneration = 0;
  settingsGeneration = 0;
  latestSeq = -1;
  notice;
  sessionRevision = 0;
  sessions = /* @__PURE__ */ new Map();
  connect(settings, credentials) {
    const connection = this.connection = { settings, credentials };
    this.signature = "";
    this.capture();
    return () => {
      if (this.connection !== connection) return;
      this.connection = void 0;
      this.sessions.clear();
      this.signature = "";
      this.capture();
    };
  }
  enqueue(work) {
    const pending = this.queue.then(work);
    this.queue = pending.catch(() => {
    });
    return pending;
  }
  read(connection) {
    if (this.connection !== connection) throw new Error("Account connection changed");
    const row = accountSettingsRow(connection.settings);
    if (!row) throw new Error("Account settings are unavailable");
    return { ...row, value: row.value };
  }
  async write(connection, patch) {
    const row = this.read(connection);
    await connection.settings.mutate(row.ns, Object.entries(patch).map(([field, value]) => ({ op: "set", path: [field], value })), row.revision);
    this.settingsGeneration++;
    return "applied";
  }
  execute(raw) {
    const command = parseAccountCommand(raw);
    const connection = this.connection;
    return this.enqueue(async () => {
      if (!connection || this.connection !== connection) return "rejected";
      try {
        return await this.executeCommand(connection, command);
      } catch {
        this.logger.warn("llm-openkodo: account command failed; reload settings and retry");
        return "unknown";
      }
    });
  }
  /**
   * Write one or more profile fields on the same serialized lane as account
   * commands. Used by native surfaces that manage settings the Web UI owns in
   * its own form (model visibility, auto-switch, ...).
   */
  updateProfile(patch) {
    const connection = this.connection;
    return this.enqueue(async () => {
      if (!connection || this.connection !== connection) return "rejected";
      try {
        return await this.write(connection, patch);
      } catch {
        this.logger.warn("llm-openkodo: profile update failed; reload settings and retry");
        return "unknown";
      }
    });
  }
  async executeCommand(connection, command) {
    const { credentials } = connection;
    let value = this.read(connection).value;
    if (command.kind === "auto-switch") return this.write(connection, { autoSwitch: command.value });
    if (command.kind === "add") {
      const ref = ACCOUNT_REF_PREFIX + command.id.toUpperCase();
      if (value.accounts?.some((account2) => account2.id === command.id && account2.apiKeyEnv === ref)) return "applied";
      const previousRef = accountRefOf(value);
      let accounts2 = [...accountsOf(value)];
      const configured = await Promise.all(accounts2.map((account2) => credentials.describe(credentialRef(account2.apiKeyEnv))));
      if (value.accounts == null) accounts2 = accounts2.filter((account2, index) => account2.name || configured[index]?.configured);
      if (accounts2.length >= MAX_ACCOUNTS || accounts2.some((account2) => account2.id === command.id || account2.apiKeyEnv === ref)) return "rejected";
      await credentials.set(credentialRef(ref), command.key.trim());
      try {
        value = this.read(connection).value;
        const retained = accountsOf(value).filter((account2) => value.accounts != null || account2.name || accounts2.some((saved) => saved.apiKeyEnv === account2.apiKeyEnv));
        if (retained.length >= MAX_ACCOUNTS || retained.some((account2) => account2.id === command.id || account2.apiKeyEnv === ref)) {
          throw new Error("Account list changed while storing the credential");
        }
        const added = {
          id: command.id,
          name: command.name.trim(),
          apiKeyEnv: ref,
          ...command.plan ? { plan: command.plan } : {}
        };
        const selected = accountRefOf(value) === previousRef && configured.every((info) => !info.configured) ? ref : accountRefOf(value);
        const next = [...moveAccountFirst([...retained, added], selected)];
        return await this.write(connection, {
          accounts: next,
          apiKeyEnv: next[0].apiKeyEnv,
          ...command.plan ? syncedPlanPatch(next, value.kodoPlan) : {}
        });
      } catch (error) {
        await credentials.unset(credentialRef(ref)).catch(() => {
          this.logger.warn("llm-openkodo: could not clean up an unused account credential");
        });
        throw error;
      }
    }
    const account = accountsOf(value).find((account2) => account2.apiKeyEnv === command.ref);
    if (!account) return "rejected";
    if (command.kind === "replace-key") {
      const info = await credentials.describe(credentialRef(command.ref));
      if (!info.writable) return "rejected";
      if (!accountsOf(this.read(connection).value).some((entry) => entry.id === account.id && entry.apiKeyEnv === command.ref)) return "rejected";
      await credentials.set(credentialRef(command.ref), command.key.trim());
      return "applied";
    }
    if (command.kind === "remove") {
      let previous;
      if (ownsAccountCredential(account)) {
        const info = await credentials.describe(credentialRef(command.ref));
        if (info.configured && !info.writable) return "rejected";
        previous = await credentials.resolve(credentialRef(command.ref));
        if (!accountsOf(this.read(connection).value).some((entry) => entry.id === account.id && entry.apiKeyEnv === command.ref)) return "rejected";
        if (info.configured) await credentials.unset(credentialRef(command.ref));
      }
      try {
        value = this.read(connection).value;
        const accounts2 = accountsOf(value).filter((entry) => entry.apiKeyEnv !== command.ref);
        return await this.write(connection, {
          accounts: [...accounts2],
          apiKeyEnv: accounts2[0]?.apiKeyEnv ?? accountRefOf(value),
          ...accounts2.length > 0 ? syncedPlanPatch(accounts2, value.kodoPlan) : {}
        });
      } catch (error) {
        if (previous && this.connection === connection && accountsOf(this.read(connection).value).some((entry) => entry.id === account.id && entry.apiKeyEnv === command.ref)) await credentials.set(credentialRef(command.ref), previous.value).catch(() => {
          this.logger.warn("llm-openkodo: could not restore an account credential after a refused removal");
        });
        throw error;
      }
    }
    const accounts = [...accountsOf(this.read(connection).value)];
    if (command.kind === "rename") return this.write(connection, {
      accounts: accounts.map((account2) => account2.apiKeyEnv === command.ref ? { ...account2, name: command.name.trim() } : account2)
    });
    if (command.kind === "set-plan") {
      if (value.accounts?.some((entry) => entry.apiKeyEnv === command.ref)) {
        return this.write(connection, {
          accounts: accounts.map((entry) => entry.apiKeyEnv === command.ref ? { ...entry, plan: command.plan } : entry),
          ...command.ref === accountRefOf(value) ? { kodoPlan: command.plan } : {}
        });
      }
      if (value.accounts == null && command.ref === accountRefOf(value)) {
        return this.write(connection, { kodoPlan: command.plan });
      }
      return "rejected";
    }
    if (command.kind === "select") {
      const next = [...moveAccountFirst(accounts, command.ref)];
      return this.write(connection, {
        accounts: next,
        apiKeyEnv: command.ref,
        ...syncedPlanPatch(next, value.kodoPlan)
      });
    }
    const from = accounts.findIndex((account2) => account2.apiKeyEnv === command.ref);
    if (from < 0 || command.toIndex >= accounts.length) return "rejected";
    if (from === command.toIndex) return "applied";
    const [moved] = accounts.splice(from, 1);
    accounts.splice(command.toIndex, 0, moved);
    return this.write(connection, {
      accounts,
      apiKeyEnv: accounts[0].apiKeyEnv,
      ...syncedPlanPatch(accounts, value.kodoPlan)
    });
  }
  /**
   * The Host announces every revision of this profile entry, including edits
   * made outside this manager (forms, native config, `A -> C -> A` round
   * trips). Counting them keeps `capture()` free of `settings.describe()`,
   * which deep-clones every namespace, on request and usage-poll hot paths.
   */
  settingsChanged() {
    this.settingsGeneration++;
  }
  /** A freshness fence prevents an old request from overriding a later user choice. */
  capture() {
    const config = this.config();
    const signature = JSON.stringify([accountIdentity(config), this.credentialGeneration, this.settingsGeneration]);
    if (signature !== this.signature) {
      this.signature = signature;
      this.generation++;
      this.notice = void 0;
      const refs = new Set(accountsOf(config).map((account) => account.apiKeyEnv));
      for (const [id, selection] of this.sessions) {
        if (selection.ref !== void 0 && !refs.has(selection.ref)) this.sessions.delete(id);
        else if (selection.notice) delete selection.notice;
      }
    }
    return this.generation;
  }
  credentialChanged() {
    this.credentialGeneration++;
    this.capture();
  }
  lastSwitch() {
    this.capture();
    return this.notice;
  }
  sessionAccount(sessionId, config = this.config()) {
    this.capture();
    const selected = this.sessions.get(sessionId);
    const ref = selected?.ref !== void 0 && accountsOf(config).some((account) => account.apiKeyEnv === selected.ref) ? selected.ref : accountRefOf(config);
    return {
      ref,
      revision: selected?.revision ?? 0,
      ...selected?.ref === ref && selected.notice ? { notice: selected.notice } : {}
    };
  }
  /** Give a pending dispatch a revision without pinning the default
   * account before settlement or creating state from UI reads. */
  captureSession(sessionId, config = this.config()) {
    const { ref, revision } = this.sessionAccount(sessionId, config);
    if (revision !== 0) return { ref, revision };
    const next = ++this.sessionRevision;
    this.sessions.set(sessionId, { revision: next, seq: -1 });
    return { ref, revision: next };
  }
  selectSession(sessionId, ref) {
    const config = this.config();
    if (!accountsOf(config).some((account) => account.apiKeyEnv === ref)) {
      throw new RemoteError("gateway/bad-request", "Unknown OpenKodo account", {});
    }
    this.capture();
    this.sessions.set(sessionId, { ref, revision: ++this.sessionRevision, seq: -1 });
    return { ref };
  }
  removeSession(sessionId) {
    this.sessions.delete(sessionId);
  }
  settle(event) {
    if (event.generation !== this.capture()) return;
    if (accountIdentity(this.config()) !== accountIdentity(event.config) || !accountsOf(this.config()).some((account) => account.apiKeyEnv === event.ref)) return;
    if (event.sessionId === void 0) {
      if (event.seq < this.latestSeq) return;
      this.latestSeq = event.seq;
      this.notice = event.notice;
      return;
    }
    const session = this.sessions.get(event.sessionId);
    if (!session || event.sessionRevision !== session.revision || event.seq < session.seq) return;
    const { revision } = session;
    const promote = event.notice && event.notice.reason !== "rate-limit" && event.config.autoSwitch;
    const ref = promote ? event.ref : session.ref ?? accountRefOf(event.config);
    this.sessions.set(event.sessionId, {
      ref,
      revision: promote && ref !== session.ref ? ++this.sessionRevision : revision,
      seq: event.seq,
      ...event.notice ? { notice: event.notice } : {}
    });
  }
};
var KodoAccountsService = class extends TypertRemoteService2 {
  constructor(ctx, options) {
    super(ctx, "openkodoAccounts");
    this.options = options;
  }
  execute(command) {
    return this.options.manager.execute(command);
  }
  readSession(sessionId) {
    this.requireOwner();
    const { ref, notice } = this.options.manager.sessionAccount(sessionId);
    return { ref, ...notice ? { notice } : {} };
  }
  selectSession(sessionId, ref) {
    this.requireOwner();
    return this.options.manager.selectSession(sessionId, ref);
  }
  requireOwner() {
    if (this.ctx.invocation?.peer.principal.kind !== "owner") {
      throw new RemoteError("gateway/bad-request", "OpenKodo session account requires the host owner", {});
    }
  }
};
var USAGE_MAX_BYTES = 1024 * 1024;
var ALLOWANCES_MAX_BYTES = 2 * 1024 * 1024;
var ALLOWANCES_TTL_MS = 30 * 6e4;
var USAGE_MIN_INTERVAL_MS = 1e4;
function patchMonthlyWindow(window, remaining) {
  if (window.limit === void 0 || window.limit <= 0) return window;
  const used = Math.round(Math.max(0, window.limit - remaining) * 100) / 100;
  return {
    ...window,
    status: remaining <= 0 ? "rate-limited" : "ok",
    percent: Math.round(Math.min(100, Math.max(0, used / window.limit * 100)) * 100) / 100,
    used
  };
}
var KodoUsageService = class extends TypertRemoteService2 {
  constructor(ctx, options) {
    super(ctx, "openkodoUsage");
    this.options = options;
    this.transport = options.transport ?? new ProxyTransport();
    if (!options.transport) ctx.effect(() => () => this.transport.dispose());
  }
  identities = /* @__PURE__ */ new Map();
  transport;
  allowances;
  allowancesUntil = 0;
  async read() {
    try {
      const usage = await this.readRef(this.options.activeRef?.());
      const lastSwitch = this.options.lastSwitch?.();
      const lastFailure = this.options.lastFailure?.();
      return {
        ...usage,
        ...lastSwitch === void 0 ? {} : { lastSwitch },
        ...lastFailure === void 0 ? {} : { lastFailure }
      };
    } catch (error) {
      const lastSwitch = this.options.lastSwitch?.();
      if (lastSwitch && error instanceof RemoteError && error.code === "openkodo/usage-unavailable") {
        throw new RemoteError(
          "openkodo/usage-unavailable",
          error.message,
          { ...error.details, lastSwitch },
          { cause: error }
        );
      }
      throw error;
    }
  }
  async readAccount(ref) {
    if (!this.options.accountRefs?.().includes(ref)) {
      throw new RemoteError("gateway/bad-request", "Unknown OpenKodo account", {});
    }
    return this.readRef(ref);
  }
  /** Token usage of this plugin's committed replies in one DSH session. */
  async readSessionUsage(sessionId) {
    const session = this.options.sessions?.()?.get(sessionId);
    if (!session) return summarizeSessionUsage(sessionId, []);
    return summarizeSessionUsage(sessionId, await session.readEvents());
  }
  /**
   * The per-model spend allowances OpenKodo publishes for every tier.
   *
   * The endpoint is public, carries no account state and changes only when the
   * gateway re-publishes its plans, so one answer is reused for a long while
   * rather than fetched per page view. A failure keeps the last good answer: a
   * planner showing slightly stale caps is better than one that cannot open.
   * @returns the published allowances.
   */
  async readAllowances() {
    if (this.allowances && Date.now() < this.allowancesUntil) return this.allowances.value;
    const origin = this.options.baseURL().replace(/\/v1$/, "");
    const endpoint = diagnosticURL(`${origin}/api/public/plans`);
    const signal = AbortSignal.timeout(1e4);
    let result;
    try {
      result = await fetchJsonResponse(`${origin}/api/public/plans`, {
        headers: { ...attributionHeaders2(), Accept: "application/json" },
        signal,
        redirect: "error"
      }, ALLOWANCES_MAX_BYTES, "identity", this.transport.forProxy(this.options.proxyURL?.() ?? ""));
    } catch (error) {
      if (this.allowances) return this.allowances.value;
      const invalid = error instanceof SyntaxError || error instanceof RangeError;
      throw new RemoteError("openkodo/allowances-unavailable", `Could not read ${endpoint}: ${transportFailure(error)}`, {
        retryable: true,
        retainPrevious: !invalid
      }, { cause: error });
    }
    const { response, body } = result;
    if (!response.ok) {
      if (this.allowances) return this.allowances.value;
      throw new RemoteError(
        "openkodo/allowances-unavailable",
        `OpenKodo allowances unavailable (HTTP ${response.status})`,
        {
          retryable: response.status === 408 || response.status === 429 || response.status >= 500,
          retainPrevious: response.status === 408 || response.status === 429 || response.status >= 500,
          status: response.status
        }
      );
    }
    const value = parseKodoAllowances(body);
    this.allowances = { value };
    this.allowancesUntil = Date.now() + ALLOWANCES_TTL_MS;
    return value;
  }
  /**
   * Record what the gateway said one finished request cost.
   *
   * The value arrives between quota reads, so the pool balance is patched into
   * the last reading instead of forcing another upstream call; the next read
   * inside the spacing window then returns the patched snapshot, and a later one
   * refreshes the rolling windows from upstream.
   * @param ref - the account that served the request.
   * @param credits - the amounts the gateway reported, in micro-credits.
   */
  recordRequestCredits(ref, credits) {
    const refs = this.options.accountRefs?.();
    if (refs && !refs.includes(ref)) return;
    const record2 = this.identities.get(ref);
    if (record2?.lastResult === void 0) return;
    const remaining = credits.remainingMicros / 1e6;
    const reported = {
      used: credits.usedMicros / 1e6,
      remaining,
      at: Number.isSafeInteger(credits.at) && credits.at >= 0 ? credits.at : Date.now(),
      ...credits.model === void 0 ? {} : { model: credits.model },
      ...credits.requestId === void 0 ? {} : { requestId: credits.requestId }
    };
    record2.lastResult = {
      ...record2.lastResult,
      monthly: patchMonthlyWindow(record2.lastResult.monthly, remaining),
      balance: Math.round(remaining * 100) / 100,
      lastRequest: reported
    };
  }
  async readRef(ref) {
    const identityKey = ref ?? "";
    const refs = this.options.accountRefs?.();
    if (refs) for (const saved of this.identities.keys()) {
      if (saved && !refs.includes(saved)) this.identities.delete(saved);
    }
    const baseURL = assertBaseURL(this.options.baseURL()).replace(/\/$/, "");
    const proxyURL = assertProxyURL(this.options.proxyURL?.());
    let key;
    try {
      key = await this.options.resolveApiKey(ref);
    } catch (error) {
      this.identities.delete(identityKey);
      const missing = error instanceof Error && "code" in error && error.code === "MISSING_CREDENTIAL";
      throw new RemoteError("openkodo/usage-unavailable", missing ? "OpenKodo API key is not configured" : "Could not resolve the OpenKodo API key", {
        retryable: !missing,
        retainPrevious: false,
        ...missing ? { missingCredential: true } : {}
      }, { cause: error });
    }
    if (!key) {
      this.identities.delete(identityKey);
      throw new RemoteError("openkodo/usage-unavailable", "OpenKodo API key is not configured", {
        retryable: false,
        retainPrevious: false,
        missingCredential: true
      });
    }
    let identity = this.identities.get(identityKey);
    if (identity?.baseURL !== baseURL || identity.proxyURL !== proxyURL || identity.key !== key) {
      identity = { baseURL, proxyURL, key, source: randomUUID2(), lastCallAt: 0 };
      this.identities.set(identityKey, identity);
    }
    const record2 = identity;
    const { source } = record2;
    if (record2.inFlight) return record2.inFlight;
    const since = Date.now() - record2.lastCallAt;
    if (since < USAGE_MIN_INTERVAL_MS && record2.lastResult !== void 0) return record2.lastResult;
    const pending = record2.inFlight = (async () => {
      if (since < USAGE_MIN_INTERVAL_MS) await delay2(USAGE_MIN_INTERVAL_MS - since);
      record2.lastCallAt = Date.now();
      const usage = await this.fetchUsage(baseURL, key, source, proxyURL, this.transport.forProxy(proxyURL));
      record2.lastResult = usage;
      return usage;
    })();
    try {
      return await pending;
    } finally {
      if (record2.inFlight === pending) record2.inFlight = void 0;
    }
  }
  async fetchUsage(baseURL, key, source, proxyURL, fetcher) {
    const origin = baseURL.replace(/\/v1$/, "");
    const endpoint = diagnosticURL(`${origin}/api/plugin/usage`);
    const signal = AbortSignal.timeout(1e4);
    let result;
    try {
      result = await fetchJsonResponse(
        `${origin}/api/plugin/usage`,
        {
          headers: { ...attributionHeaders2(), Authorization: `Bearer ${key}`, Accept: "application/json" },
          signal,
          redirect: "error"
        },
        USAGE_MAX_BYTES,
        "identity",
        fetcher,
        (response2) => readUsageError(response2, { apiKey: key, baseURL, proxyURL, signal })
      );
    } catch (error) {
      const invalid = error instanceof SyntaxError || error instanceof RangeError;
      const detail = error instanceof SyntaxError ? "invalid JSON response" : error instanceof RangeError ? `response exceeds the ${USAGE_MAX_BYTES} byte limit` : transportFailure(error);
      throw new RemoteError("openkodo/usage-unavailable", `Could not read ${endpoint}: ${detail}`, {
        retryable: true,
        retainPrevious: !invalid,
        source
      }, { cause: error });
    }
    const { response, body } = result;
    if (!response.ok) {
      const temporary = response.status === 408 || response.status === 429 || response.status >= 500;
      const hint = response.status === 401 || response.status === 403 ? ". Check your API key and OpenKodo plan permissions." : response.status === 402 ? ". The account is out of credits; wait for the next period, top up, or switch to another account." : response.status === 429 ? ". The 5-hour limit or the concurrency cap was reached; wait for the Retry-After window or switch to another account." : "";
      const reason = typeof body === "string" && body ? ` Upstream: ${body}` : "";
      throw new RemoteError("openkodo/usage-unavailable", `OpenKodo usage unavailable (HTTP ${response.status})${hint}${reason}`, {
        retryable: temporary,
        retainPrevious: temporary,
        status: response.status,
        source
      });
    }
    try {
      const usage = parseKodoUsage(readOpenKodoUsage(body));
      return { ...usage, source };
    } catch (error) {
      throw new RemoteError("openkodo/usage-unavailable", "Invalid OpenKodo usage response", {
        retryable: true,
        retainPrevious: false,
        source
      }, { cause: error });
    }
  }
};

// src/adapter.ts
var MAX_REJECTED_KEY_REFS = 64;
var MAX_CREDENTIAL_VERSIONS = 64;
function observe(observer) {
  if (observer === void 0) return;
  try {
    observer();
  } catch {
  }
}
function requestMaxTokens(model, limits, requested) {
  const configured = limits[modelSettingsKey(model)]?.maxTokens ?? void 0;
  const allowance = configured === void 0 ? requested : Math.min(requested ?? configured, configured);
  return allowance ?? model.maxTokens;
}
function resolveReasoningLevel(model, explicit, limits, onWarning) {
  const effort = explicit ?? limits[modelSettingsKey(model)]?.defaultReasoningEffort;
  if (effort == null) return void 0;
  if (reasoningChoices(model, onWarning).some((choice) => choice.id === effort)) return effort;
  if (explicit === void 0) {
    onWarning(`default reasoning effort "${effort}" is unavailable for model "${model.id}" on ${model.api}, using gateway default`);
    return void 0;
  }
  throw new LlmError3(
    `openkodo model "${model.id}" does not support reasoning effort "${effort}"`,
    "UNSUPPORTED_REASONING_EFFORT"
  );
}
var OpenKodoRequestExecutor = class {
  constructor(options, transport) {
    this.options = options;
    this.transport = transport;
  }
  /** One account, one SDK attempt; host recovery still owns failures after output. */
  async *stream(options, snapshot) {
    yield* this.attempt(options, snapshot);
  }
  async *attempt(options, snapshot) {
    var _stack = [];
    try {
      if (options.stop !== void 0) {
        throw new LlmError3("llm-openkodo does not support GenerateOptions.stop", "UNSUPPORTED_OPTION");
      }
      const { config, provider, model, sessionId } = snapshot;
      const maxTokens = requestMaxTokens(model, config.modelLimits, options.maxTokens);
      const reasoning = resolveReasoningLevel(
        model,
        options.reasoningEffort,
        config.modelLimits,
        (reason) => observe(() => this.options.onModelWarning?.({ model: model.id, reason }))
      );
      const consumer = new AbortController();
      const upstream = options.signal === void 0 ? consumer.signal : AbortSignal.any([options.signal, consumer.signal]);
      const watchdog = __using(_stack, idleWatchdog(upstream, config.streamIdleTimeoutMs, "LLM_STREAM_IDLE_TIMEOUT"));
      const preparation = __using(_stack, deadline(watchdog.signal, config.requestPreparationTimeoutMs ?? DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS, "LLM_PREPARATION_TIMEOUT"));
      try {
        const apiKey = snapshot.apiKey ?? await waitWithSignal(
          () => this.options.resolveApiKey(config, preparation.signal),
          preparation.signal
        );
        if (!apiKey) throw new LlmError3("llm-openkodo: no credential resolved for the route", "MISSING_CREDENTIAL");
        const containsImage = options.messages.some((message) => contentHasImage2(message.content));
        if (containsImage && !model.input.includes("image")) {
          throw new LlmError3(`openkodo model "${model.id}" does not support image input`, "UNSUPPORTED_CONTENT");
        }
        let imageRequest;
        if (containsImage) {
          const access = this.options.imageAccess;
          const store = access?.resolveAttachments();
          if (access === void 0 || store === void 0) {
            throw new LlmError3("llm-openkodo image input requires the durable attachment service", "UNSUPPORTED_CONTENT");
          }
          imageRequest = {
            attachments: store,
            resolveImageAccess: (ref) => access.resolveImageAccess(store, ref),
            maxImages: config.maxImages ?? void 0,
            maxRequestImageBytes: config.maxRequestImageBytes,
            requestImagePolicy: {
              maxPixels: config.requestImagePixelBudget,
              maxBytes: config.requestImageMaxBytes
            }
          };
        }
        const onReplayDegrade = this.options.onReplayDegrade === void 0 ? void 0 : (reason) => {
          observe(() => this.options.onReplayDegrade?.(reason));
        };
        const context = await waitWithSignal(() => imageRequest === void 0 ? Promise.resolve(toPiContext(options, void 0, onReplayDegrade)) : toPiContext({ ...options, signal: preparation.signal }, imageRequest, onReplayDegrade), preparation.signal);
        preparation[Symbol.dispose]();
        watchdog.signal.throwIfAborted();
        const transcript = normalizeContext(context);
        const usageContext = piContextUsageKey(context, options.provider, model.id);
        const servedRef = snapshot.config.apiKeyEnv;
        const transported = this.transport.forProxy(config.proxyURL) ?? globalThis.fetch;
        let creditsReported = false;
        const creditedFetch = config.requestCredits === false ? transported : creditObservingFetch(
          transported,
          () => this.transport.dispatcherFor(config.proxyURL),
          (credits) => {
            creditsReported = true;
            observe(() => this.options.onRequestCredits?.({ ref: servedRef, credits }));
          }
        );
        const reportEstimatedCredits = () => {
          if (creditsReported || config.requestCredits === false) return;
          const used = streamedUsage;
          if (used === void 0) return;
          const price = this.options.priceOf?.(model.id);
          if (price === void 0) return;
          const requestUsd = estimateRequestCostUsd(price, {
            input: used.inputTokens,
            // The gateway reports the cached portion only when it is non-zero.
            cacheRead: used.cacheReadTokens ?? 0,
            output: used.outputTokens
          });
          if (requestUsd === void 0) return;
          const usedMicros = Math.round(requestUsd * 1e6);
          if (!Number.isSafeInteger(usedMicros) || usedMicros <= 0) return;
          creditsReported = true;
          observe(() => this.options.onRequestCredits?.({
            ref: servedRef,
            credits: {
              usedMicros,
              // The pool after this request is unknown without a gateway report;
              // the next quota poll supplies it. `used` is what the history reads.
              remainingMicros: 0,
              model: model.id,
              at: Date.now(),
              estimated: true
            }
          }));
        };
        const diagnostics = new GatewayDiagnostics({
          provider: String(options.provider),
          model: model.id,
          apiKey,
          proxyURL: config.proxyURL,
          fetch: creditedFetch,
          contextWindow: model.contextWindow,
          maxTokens: maxTokens ?? model.maxTokens,
          get estimatedContextTokens() {
            return estimateContextTokens(transcript).tokens;
          }
        });
        const diagnosticsFetch = diagnostics.fetch;
        let httpStatus;
        const observedFetch = async (input, init) => {
          const response = await diagnosticsFetch(input, init);
          if (!response.ok) httpStatus = response.status;
          return response;
        };
        const failureFacts = () => {
          const retryAt = diagnostics.retryDeadline();
          const retryAfterMs = retryAt === void 0 ? void 0 : retryAt - Date.now();
          return {
            ...httpStatus === void 0 ? {} : { status: httpStatus },
            ...retryAfterMs === void 0 || !Number.isFinite(retryAfterMs) || retryAfterMs <= 0 ? {} : { providerRetryAfterMs: retryAfterMs }
          };
        };
        const reasoningOptions = reasoningRequest(reasoningIntent(model, reasoning, (reason) => observe(() => this.options.onModelWarning?.({ model: model.id, reason }))));
        const events = provider.streamSimple(model, transcript, {
          apiKey,
          fetch: observedFetch,
          ...reasoningOptions,
          ...options.temperature === void 0 ? {} : { temperature: options.temperature },
          ...maxTokens === void 0 ? {} : { maxTokens },
          sessionId,
          signal: watchdog.signal,
          // OpenKodo receives the harness attribution and nothing else: no
          // provider-specific session header and no foreign client identity.
          headers: { ...attributionHeaders3() },
          // The agent recovery layer owns visible attempts; one adapter call is
          // one SDK attempt.
          maxRetries: 0
        });
        const iterator = toStreamChunks(events, model.contextWindow, options.signal, model.id, options.provider, maxTokens, usageContext)[Symbol.asyncIterator]();
        let exhausted = false;
        let streamedUsage;
        try {
          while (true) {
            const result = await waitWithSignal(() => watchdog.next(iterator), watchdog.signal);
            if (timeoutOf(watchdog.signal, "LLM_REQUEST_TIMEOUT")) throw new LlmError3("openkodo whole request timeout", "TIMEOUT");
            if (timeoutOf(watchdog.signal, "LLM_STREAM_IDLE_TIMEOUT") !== void 0) {
              throw new LlmError3("openkodo stream idle timeout", "TIMEOUT");
            }
            if (result.done) {
              exhausted = true;
              return;
            }
            const chunk = result.value;
            if (chunk.type === "usage") streamedUsage = chunk.usage;
            if (chunk.type === "finish" && chunk.reason.kind === "error") {
              const failure = chunk.reason.failure;
              const message = await waitWithSignal(() => diagnostics.failureMessage(failure.message), watchdog.signal);
              const code = await waitWithSignal(() => diagnostics.failureCode(failure.code), watchdog.signal);
              const refusal = await waitWithSignal(() => diagnostics.refusal(), watchdog.signal);
              if (refusal !== void 0) {
                observe(() => this.options.onModelUnavailable?.({ model: model.id, at: Date.now(), ...refusal }));
              }
              const facts = await waitWithSignal(() => diagnostics.failureFacts(code), watchdog.signal);
              observe(() => this.options.onFailureFacts?.({ model: model.id, code, facts }));
              const finished = { ...chunk, reason: options.signal?.aborted ? { kind: "aborted", failure: { code: "ABORTED", message: "openkodo request aborted by caller" } } : { ...chunk.reason, failure: { ...chunk.reason.failure, message, code, ...failureFacts() } } };
              yield finished;
            } else {
              if (chunk.type === "finish") reportEstimatedCredits();
              yield chunk;
            }
          }
        } finally {
          if (!exhausted) {
            consumer.abort("openkodo stream consumer stopped");
            try {
              void iterator.return(void 0).catch(() => {
              });
            } catch (_abortedSdkTeardown) {
            }
          }
        }
      } catch (error) {
        if (timeoutOf(preparation.signal, "LLM_PREPARATION_TIMEOUT")) {
          throw new LlmError3("openkodo credential/image preparation timeout", "TIMEOUT", { cause: error });
        }
        if (timeoutOf(watchdog.signal, "LLM_REQUEST_TIMEOUT")) {
          throw new LlmError3("openkodo whole request timeout", "TIMEOUT", { cause: error });
        }
        if (timeoutOf(watchdog.signal, "LLM_STREAM_IDLE_TIMEOUT") !== void 0) {
          throw new LlmError3("openkodo stream idle timeout", "TIMEOUT", { cause: error });
        }
        if (options.signal?.aborted) {
          throw new LlmError3("openkodo request aborted by caller", "ABORTED", { cause: error });
        }
        throw error;
      }
    } catch (_) {
      var _error = _, _hasError = true;
    } finally {
      __callDispose(_stack, _error, _hasError);
    }
  }
};
var SESSION_HEADER_PREFIX = "dsh-kodo-session-";
function kodoSessionValue(sessionId) {
  if (sessionId === void 0 || sessionId.length === 0) return randomUUID3();
  if (!/[^\x21-\x7e]/.test(sessionId) && !sessionId.startsWith(SESSION_HEADER_PREFIX)) return sessionId;
  return SESSION_HEADER_PREFIX + createHash3("sha256").update(sessionId, "utf16le").digest("base64url");
}
var REFUSED_MEMBER_REASON = new RegExp([
  // `unsupported parameter: text.format`, `unknown field "foo"`, `invalid option bar`
  String.raw`(?:unsupported|not supported|does not support|unrecognized|unknown|invalid)\s+(?:field|parameter|property|option|argument|key|attribute)\b`,
  // `unsupported 'text.format'`, `unknown "foo"`
  String.raw`(?:unsupported|not supported|unrecognized|unknown|invalid)\s+["'\x60][^"'\x60]+["'\x60]`
].join("|"), "i");
function responsesFallbackEligible(failure) {
  if (["AUTH", "QUOTA", "RATE_LIMIT", "SERVER", "TIMEOUT", "ABORTED", "MISSING_CREDENTIAL", "INVALID_CREDENTIAL"].includes(failure.code)) return false;
  if (failure.status === 404 || failure.status === 405 || failure.status === 501) return true;
  if (failure.status !== 400 && failure.status !== 422) return false;
  return REFUSED_MEMBER_REASON.test(failure.message ?? "");
}
var OpenKodoAdapter = class extends LlmAdapter {
  constructor(options) {
    super();
    this.options = options;
    this.ownsTransport = options.transport === void 0;
    this.transport = options.transport ?? new ProxyTransport();
    this.requestExecutor = new OpenKodoRequestExecutor(options, this.transport);
    const catalogs = options.catalog ? void 0 : new KodoCatalogManager({
      transport: this.transport,
      onFallback: options.onFallback,
      onOmitted: options.onOmitted,
      onRefresh: options.onCatalogRefresh,
      onWarning: options.onCatalogWarning,
      resolveApiKey: (config) => options.resolveApiKey(config)
    });
    this.resolveCatalog = options.catalog ?? ((config) => catalogs.forConfig(config));
  }
  resolveCatalog;
  transport;
  /** An injected transport is shared with the Host and must not be disposed here. */
  ownsTransport;
  requestExecutor;
  /** Per-reference rejection deadlines, isolated by the gateway that rejected it. */
  rejectedKeys = /* @__PURE__ */ new Map();
  /**
   * Reference updates invalidate rejections from attempts using an older key.
   * Values are globally monotonic epochs, so pruning never reuses a version.
   */
  credentialVersions = /* @__PURE__ */ new Map();
  credentialEpoch = 0;
  /** Monotonic sequence of the latest request this adapter started. */
  callSeq = 0;
  /**
   * Models that refused the Responses protocol. A gateway that advertises
   * `responses` in its public catalog can still refuse the endpoint for one
   * model, so the refusal is remembered and later requests go straight to Chat
   * Completions instead of paying for a rejection per call.
   */
  responsesUnsupported = /* @__PURE__ */ new Set();
  nextCallSequence() {
    return this.options.nextCallSequence?.() ?? ++this.callSeq;
  }
  /**
   * Release this adapter's own resources. The Host composition shares one
   * ProxyTransport across the adapter and its services, so only an
   * adapter-created transport is disposed here.
   */
  async dispose() {
    if (this.ownsTransport) await this.transport.dispose();
  }
  /**
   * The catalog resolver for one configuration, rebuilding on the facts it
   * owns. Public for the plugin's discovery registration, which resolves the
   * current configuration the same way the adapter does.
   * @param config - the endpoint and refresh interval for the raw catalog.
   * @returns the resolver caching catalog values, independent of deployment limits.
   */
  catalogOf(config) {
    return this.resolveCatalog(config);
  }
  providerInfo(provider) {
    return { id: provider, name: DISPLAY_NAME };
  }
  /**
   * Expose the route's configured retry policy so `@deepseek-ai/dsh-llm-retry`
   * honors longer upstream `Retry-After` delays instead of falling back to the
   * 10s host default.
   */
  providerRetryPolicy(_provider) {
    const config = this.options.config();
    return resolveRetryPolicy2(config.retryPolicy ?? defaultKodoRetryPolicy(), "llm-openkodo.retryPolicy");
  }
  /**
   * Report the exact request-image projection this route serializes: the
   * configured pixel budget decides the dimensions and the configured
   * encoded-byte target caps the bytes, matching conversion.ts's per-request
   * target. The token meter must price what is sent, not the normalized source.
   * Synchronous by contract; the live configuration is readable without I/O.
   */
  imageRequestTarget(_provider, _model, image) {
    const config = this.options.config();
    const target = requestImageTargetFor(image, {
      maxPixels: config.requestImagePixelBudget,
      maxBytes: config.requestImageMaxBytes
    });
    return {
      width: target.width,
      height: target.height,
      maxBytes: target.maxBytes,
      maxImageBytes: target.maxImageBytes,
      imageTargetBytes: target.imageTargetBytes
    };
  }
  /**
   * Advertise the route's models, each row with the request estimate it carries
   * right now. `badge` travels only this catalog path: DSH 0.2.2+ hands it to
   * whichever contribution holds the single-occupant model-label slot. An older
   * registry drops the key, and exact-route resolution never carries it into a
   * request.
   */
  async listModels(_provider) {
    const config = this.options.config();
    const snapshot = await this.catalogOf(config).snapshot();
    const plan = resolveActiveKodoPlanCode(config);
    const [allowances, usage] = await Promise.all([
      this.options.allowances?.().catch(() => void 0),
      this.options.accountUsage?.().catch(() => void 0)
    ]);
    const wallet = isWalletAccount(usage);
    const listed = [...snapshot.models.values()].filter((model) => isModelEnabled({ id: model.id, ...snapshot.details.get(model.id) }, config.modelVisibility) && (wallet || snapshot.details.get(model.id)?.walletOnly !== true && isModelInPlan(model.id, plan, allowances)));
    const badgeOf = this.badgePublisherOf(config, snapshot);
    return listed.map((model) => ({
      provider: PROVIDER_ID,
      id: model.id,
      name: model.name,
      inputModalities: [...model.input],
      ...badgeOf?.(model)
    }));
  }
  /**
   * The badge publisher for one listing, or undefined while the route publishes
   * none: the reader can turn the per-model estimate off. A published badge
   * would otherwise come straight back through the Host's own label fallback
   * once this plugin vacates the slot.
   */
  badgePublisherOf(config, snapshot) {
    if (config.showModelBadge === false) return void 0;
    const plan = resolveActiveKodoPlan(config);
    return (model) => {
      const badge = resolveModelCatalogBadge({ model: catalogKodoModel(snapshot, model), plan });
      if (badge === void 0) return void 0;
      const tone = badge.tone === "free" ? "success" : badge.tone;
      return { badge: { text: badge.text, tone } };
    };
  }
  async resolveModel(_provider, model, signal) {
    const snapshot = await this.modelSnapshot(model, signal);
    return this.modelInfo(snapshot.model, snapshot.config.modelLimits);
  }
  /** Capture limits and protocol before discovery can yield to a settings update. */
  async modelSnapshot(model, signal, config = structuredClone(this.options.config())) {
    var _stack = [];
    try {
      const preparation = __using(_stack, deadline(signal, config.requestPreparationTimeoutMs ?? DEFAULT_REQUEST_PREPARATION_TIMEOUT_MS, "LLM_PREPARATION_TIMEOUT"));
      let catalog;
      try {
        catalog = await this.catalogOf(config).forModel(model, preparation.signal);
      } catch (error) {
        if (timeoutOf(preparation.signal, "LLM_PREPARATION_TIMEOUT")) throw new LlmError3("openkodo discovery preparation timeout", "TIMEOUT", { cause: error });
        throw error;
      }
      const resolved = catalog.models.get(model);
      if (resolved === void 0) {
        throw new LlmError3(`openkodo has no model "${model}"`, "UNKNOWN_MODEL");
      }
      return { config, catalog, model: withModelLimit(resolved, config.modelLimits) };
    } catch (_) {
      var _error = _, _hasError = true;
    } finally {
      __callDispose(_stack, _error, _hasError);
    }
  }
  /** Keep capability resolution and eventual dispatch on the same configuration. */
  async prepareCall(_provider, model, signal) {
    const seq = this.nextCallSequence();
    const generation = this.options.accountGeneration?.() ?? 0;
    const snapshot = { generation, ...await this.modelSnapshot(model, signal) };
    return {
      model: this.modelInfo(snapshot.model, snapshot.config.modelLimits),
      stream: (options) => this.streamWithSnapshot(options, snapshot, seq)
    };
  }
  /** Report the same default allowance used by dispatch so the host can budget compaction. */
  modelInfo(model, limits) {
    const defaultMaxTokens = requestMaxTokens(model, limits);
    const reasoning = {};
    const choices = reasoningChoices(model, (reason) => observe(() => this.options.onModelWarning?.({ model: model.id, reason })));
    if (choices.length > 0) {
      reasoning.reasoning = {
        efforts: choices.map((choice) => ({ ...choice, id: ReasoningEffortId(choice.id) }))
      };
    }
    return {
      provider: PROVIDER_ID,
      id: model.id,
      name: model.name,
      inputModalities: [...model.input],
      context: { contextWindow: model.contextWindow },
      ...defaultMaxTokens === void 0 ? {} : { defaultMaxTokens },
      ...reasoning
    };
  }
  async *stream(options) {
    if (options.stop !== void 0) {
      throw new LlmError3("llm-openkodo does not support GenerateOptions.stop", "UNSUPPORTED_OPTION");
    }
    yield* this.dispatch(options, this.nextCallSequence());
  }
  async *streamWithSnapshot(options, snapshot, seq) {
    yield* this.dispatch(options, seq, snapshot);
  }
  async *dispatch(options, seq, prepared) {
    var _stack = [];
    try {
      const captured = prepared ?? { generation: this.options.accountGeneration?.() ?? 0, config: structuredClone(this.options.config()) };
      const routeSessionId = options.sessionId === void 0 ? void 0 : String(options.sessionId) || void 0;
      const sessionId = kodoSessionValue(routeSessionId);
      const sessionAccount = routeSessionId ? this.options.sessionAccount?.(routeSessionId, captured.config) : void 0;
      const whole = __using(_stack, deadline(options.signal, captured.config.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS, "LLM_REQUEST_TIMEOUT"));
      try {
        const snapshot = prepared ?? {
          generation: captured.generation,
          ...await this.modelSnapshot(options.model, whole.signal, captured.config)
        };
        for await (const chunk of this.streamAccounts({ ...options, signal: whole.signal }, { ...snapshot, sessionId, routeSessionId, sessionAccount }, seq)) {
          yield chunk;
        }
      } catch (error) {
        if (timeoutOf(whole.signal, "LLM_REQUEST_TIMEOUT")) {
          throw new LlmError3("openkodo whole request timeout", "TIMEOUT", { cause: error });
        }
        if (options.signal?.aborted) {
          yield { type: "finish", reason: { kind: "aborted", failure: { code: "ABORTED", message: "openkodo request aborted by caller" } } };
          return;
        }
        throw error;
      }
    } catch (_) {
      var _error = _, _hasError = true;
    } finally {
      __callDispose(_stack, _error, _hasError);
    }
  }
  async *streamAccounts(options, snapshot, seq) {
    const accounts = accountsOf(snapshot.config);
    if (accounts.length === 0) throw new LlmError3("OpenKodo has no accounts", "MISSING_CREDENTIAL");
    const preferred = snapshot.sessionAccount?.ref ?? accountRefOf(snapshot.config);
    const ordered = snapshot.config.autoSwitch ? [.../* @__PURE__ */ new Set([preferred, ...accounts.map((account) => account.apiKeyEnv)])] : [preferred];
    const now = Date.now();
    const gateway = assertBaseURL(snapshot.config.baseURL);
    this.pruneRejectedKeys(now);
    const usable = ordered.filter((ref) => {
      return now >= (this.rejectedKeys.get(ref)?.get(gateway)?.until ?? 0);
    });
    const candidates = this.accountCandidates(ordered, usable);
    let candidate = await candidates.next();
    if (candidate.done) return;
    let switchReason;
    let failedRef;
    while (!candidate.done) {
      const { ref, apiKey, credentialVersion, skippedRef } = candidate.value;
      let emitted = false;
      let usage;
      let retry = false;
      const retryFailure = async (failure) => {
        const reason = accountFallback({
          failure,
          emitted,
          totalTokens: usage?.usage.totalTokens ?? 0,
          aborted: options.signal?.aborted === true,
          hasNext: snapshot.config.autoSwitch === true
        });
        const rejectionTtlMs = failure ? gatewayKeyRejectionTtlMs(failure) : void 0;
        if (!emitted && !options.signal?.aborted && !usage?.usage.totalTokens && rejectionTtlMs !== void 0 && credentialVersion === (this.credentialVersions.get(ref) ?? 0)) {
          const rejectionReason = failure?.code === "RATE_LIMIT" ? "rate-limit" : failure?.code === "QUOTA" ? "quota" : "credential";
          this.rememberRejectedKey(ref, gateway, rejectionTtlMs, rejectionReason);
        }
        if (!reason || !failure) return false;
        if (snapshot.config.autoSwitch) {
          const next = await candidates.next();
          if (!next.done) {
            switchReason ??= reason;
            failedRef ??= ref;
            candidate = next;
            return true;
          }
        }
        return false;
      };
      const announce = () => {
        if (emitted) return;
        const serving = ref;
        const skippedMain = skippedRef === preferred ? this.rejectedKeys.get(preferred)?.get(gateway) : void 0;
        const replaced = skippedMain ? preferred : failedRef ?? skippedRef ?? preferred;
        const notice = serving === preferred ? void 0 : {
          // The notice names the account the journey left: the first one that
          // failed this request, else the first one skipped for a remembered
          // rejection.
          fromRef: replaced,
          toRef: serving,
          reason: skippedMain?.reason ?? switchReason ?? this.rejectedKeys.get(replaced)?.get(gateway)?.reason ?? "credential",
          at: Date.now()
        };
        observe(() => this.options.onAccountSettled?.({
          seq,
          generation: snapshot.generation,
          config: snapshot.config,
          ref: serving,
          notice,
          ...snapshot.sessionAccount ? { sessionId: snapshot.routeSessionId, sessionRevision: snapshot.sessionAccount.revision } : {}
        }));
        observe(() => this.options.onAccountSwitch?.(notice, snapshot.config, seq));
      };
      try {
        for await (const chunk of this.attemptWithProtocolFallback(options, {
          config: { ...snapshot.config, apiKeyEnv: ref },
          model: snapshot.model,
          provider: snapshot.catalog.provider,
          sessionId: snapshot.sessionId,
          ...apiKey === void 0 ? {} : { apiKey }
        })) {
          if (chunk.type === "usage") {
            usage = chunk;
            continue;
          }
          if (chunk.type === "finish") {
            const failure = chunk.reason.kind === "error" ? chunk.reason.failure : void 0;
            if (await retryFailure(failure)) {
              retry = true;
              break;
            }
            if (chunk.reason.kind === "stop" || chunk.reason.kind === "tool-calls" || chunk.reason.kind === "max-tokens") announce();
            if (usage) yield usage;
            yield chunk;
            return;
          }
          announce();
          emitted = true;
          yield chunk;
        }
        if (!retry) return;
      } catch (error) {
        if (!await retryFailure(error instanceof LlmError3 ? error : void 0)) throw error;
      }
    }
  }
  /**
   * Run one attempt, retrying once on Chat Completions when the Responses
   * protocol is refused before anything was emitted.
   * @param options - the assembled request.
   * @param snapshot - one attempt's account, model and provider.
   * @returns the chunk stream, from the primary protocol or the fallback.
   */
  async *attemptWithProtocolFallback(options, snapshot) {
    const model = snapshot.model;
    if (String(model.api) !== "openai-responses") {
      yield* this.requestExecutor.stream(options, snapshot);
      return;
    }
    const fallback = { ...model, ...model.chatFallback, api: "openai-completions" };
    const first2 = this.responsesUnsupported.has(model.id) ? fallback : model;
    for (const [index, attempt] of [first2, fallback].entries()) {
      let emitted = false;
      let charged = false;
      let fallthrough = false;
      for await (const chunk of this.requestExecutor.stream(options, { ...snapshot, model: attempt })) {
        if (chunk.type === "usage") {
          charged = true;
          yield chunk;
          continue;
        }
        if (chunk.type === "finish") {
          const failure = chunk.reason.kind === "error" ? chunk.reason.failure : void 0;
          if (failure !== void 0 && index === 0 && attempt === model && !emitted && !charged && responsesFallbackEligible(failure)) {
            this.responsesUnsupported.add(model.id);
            fallthrough = true;
            break;
          }
          yield chunk;
          return;
        }
        emitted = true;
        yield chunk;
      }
      if (!fallthrough) return;
    }
  }
  /** Every candidate is attempted; the executor resolves each key itself. */
  async *accountCandidates(ordered, usable) {
    const refs = usable.length > 0 ? usable : ordered;
    const skippedRef = ordered.find((ref) => !refs.includes(ref));
    for (const ref of refs) yield { ref, skippedRef, credentialVersion: this.credentialVersions.get(ref) ?? 0 };
  }
  /** Drop expired rejections so the maps stay bounded by the recent window. */
  pruneRejectedKeys(now) {
    for (const [ref, gateways] of this.rejectedKeys) {
      for (const [gateway, { until }] of gateways) if (now >= until) gateways.delete(gateway);
      if (gateways.size === 0) this.rejectedKeys.delete(ref);
    }
  }
  rememberRejectedKey(ref, gateway, ttlMs, reason) {
    const now = Date.now();
    this.pruneRejectedKeys(now);
    const rejected = this.rejectedKeys.get(ref) ?? /* @__PURE__ */ new Map();
    rejected.set(gateway, { until: now + ttlMs, reason });
    this.rejectedKeys.set(ref, rejected);
    while (this.rejectedKeys.size > MAX_REJECTED_KEY_REFS) {
      const oldest = this.rejectedKeys.keys().next().value;
      if (oldest === void 0 || oldest === ref) break;
      this.rejectedKeys.delete(oldest);
    }
  }
  /** A stored change to a reference outranks the gateway's last rejection of it. */
  forgetRejectedKey(ref) {
    this.credentialEpoch += 1;
    this.credentialVersions.set(ref, this.credentialEpoch);
    this.rejectedKeys.delete(ref);
    this.pruneCredentialVersions();
  }
  /**
   * Keep the version map bounded: account rosters are at most MAX_ACCOUNTS, so
   * only references that are not current accounts can push it over the cap.
   * Those are evicted first; the roster entries are kept. A pruned entry reads
   * as version 0 (unchanged), which cannot falsely match an attempt that saw a
   * real epoch (>= 1); requests started before a reference's first change keep
   * their 0 and are only reachable in the artificial overflow/rename window.
   */
  pruneCredentialVersions() {
    if (this.credentialVersions.size <= MAX_CREDENTIAL_VERSIONS) return;
    const roster = new Set(accountsOf(this.options.config()).map((account) => account.apiKeyEnv));
    for (const ref of this.credentialVersions.keys()) {
      if (this.credentialVersions.size <= MAX_CREDENTIAL_VERSIONS) return;
      if (!roster.has(ref)) this.credentialVersions.delete(ref);
    }
    while (this.credentialVersions.size > MAX_CREDENTIAL_VERSIONS) {
      const oldest = this.credentialVersions.keys().next().value;
      if (oldest === void 0) return;
      this.credentialVersions.delete(oldest);
    }
  }
};

// src/index.ts
var name = "llm-openkodo";
var inject = ["llm"];
var NS = SETTINGS_NAMESPACE;
var LEGAL_API_KEY = /^[\x21-\x7E]+$/;
function assertUsableApiKey(raw, pkg, ref) {
  const value = raw.trim();
  if (value.length === 0) {
    throw new LlmError4(
      `${pkg}: the API key resolved from ${ref} is blank; set ${ref} to the raw key (the web Models page writes it) or export it in the launching environment`,
      "INVALID_CREDENTIAL"
    );
  }
  if (!LEGAL_API_KEY.test(value)) {
    throw new LlmError4(
      `${pkg}: the API key resolved from ${ref} contains characters no HTTP header can carry; set ${ref} to the raw key alone (the web Models page writes it)`,
      "INVALID_CREDENTIAL"
    );
  }
  return value;
}
function apply(ctx, raw) {
  const config = raw && typeof raw.enabled === "object" ? raw : Config(raw);
  const entry = readConfig(config);
  validateKodoConfig(entry);
  const current = () => readConfig(config);
  const resolveApiKey = async (config2 = current()) => {
    const ref = accountRefOf(config2);
    if (!accountsOf(config2).some((account) => account.apiKeyEnv === ref)) {
      throw new LlmError4("OpenKodo has no selected account", "MISSING_CREDENTIAL");
    }
    const credentials = ctx.get("credentials");
    const hit = credentials !== void 0 ? (await credentials.resolve(credentialRef2(ref)))?.value : launchEnvironmentOf(ctx).get(ref)?.value;
    if (hit !== void 0 && hit.length > 0) return assertUsableApiKey(hit, name, ref);
    throw new LlmError4(
      `llm-openkodo: no credential; the profile resolves ${ref}, which is not set \u2014 store ${ref} through the credentials service or export it`,
      "MISSING_CREDENTIAL"
    );
  };
  registerKodoRemotes(ctx);
  const accountManager = new KodoAccountManager(current, ctx.logger);
  ctx.on("api-session/removed", (sessionId) => accountManager.removeSession(String(sessionId)));
  ctx.plugin(KodoAccountsService, { manager: accountManager });
  ctx.inject(["settings", "credentials"], (ready) => {
    ready.effect(() => accountManager.connect(ready.settings, ready.credentials));
    ready.on("settings/document-updated", (ns) => {
      if (ns === PROFILE_ENTRY_ID) accountManager.settingsChanged();
    });
  });
  const transport = new ProxyTransport();
  ctx.effect(() => () => transport.dispose());
  ctx.plugin(KodoUsageService, {
    baseURL: () => current().baseURL,
    proxyURL: () => current().proxyURL,
    transport,
    resolveApiKey: (ref) => resolveApiKey({ ...current(), apiKeyEnv: ref ?? current().apiKeyEnv }),
    activeRef: () => accountRefOf(current()),
    accountRefs: () => accountsOf(current()).map((account) => account.apiKeyEnv),
    lastSwitch: () => accountManager.lastSwitch(),
    lastFailure: () => lastFailure,
    sessions: () => ctx.get("sessions")
  });
  const logger = {
    fallback: ({ url, error }) => {
      ctx.logger.warn(`llm-openkodo: could not refresh ${url}; using last-known model data (${String(error)})`);
    },
    omitted: (ids) => {
      ctx.logger.warn(`llm-openkodo: gateway models with unusable declarations: ${ids.join(", ")}`);
    }
  };
  let registration;
  const warnedModelSettings = /* @__PURE__ */ new Set();
  const refreshPickers = () => {
    registration?.replace([PROVIDER_ID]);
  };
  let callSequence = 0;
  const catalogs = new KodoCatalogManager({
    transport,
    onFallback: logger.fallback,
    onOmitted: logger.omitted,
    onWarning: (warning) => {
      ctx.logger.warn(`llm-openkodo: ${warning}`);
    },
    onRefresh: refreshPickers,
    resolveApiKey: (config2) => resolveApiKey(config2)
  });
  const unavailableModels = /* @__PURE__ */ new Map();
  let lastFailure;
  const adapterOptions = {
    transport,
    allowances: async () => {
      const usage = ctx.get("openkodoUsage");
      return usage?.readAllowances?.();
    },
    accountUsage: async () => {
      const usage = ctx.get("openkodoUsage");
      try {
        return await usage?.read?.();
      } catch {
        return void 0;
      }
    },
    // Cost a stream the gateway did not price: the catalog is the only source of
    // tariffs, and a request must never trigger a refresh to read one.
    priceOf: (modelId) => catalogs.forConfig(current()).current()?.details.get(modelId)?.price,
    config: () => current(),
    resolveApiKey,
    accountGeneration: () => accountManager.capture(),
    sessionAccount: (sessionId, config2) => accountManager.captureSession(sessionId, config2),
    nextCallSequence: () => ++callSequence,
    onAccountSettled: (event) => {
      accountManager.settle(event);
    },
    imageAccess: {
      resolveAttachments: () => ctx.get("attachments"),
      resolveImageAccess: (attachments, ref) => resolveImageAttachmentAccess(
        attachments,
        (hostPath) => ctx.get("fs")?.processPathFromHostPath(hostPath),
        ref
      )
    },
    onReplayDegrade: (reason) => {
      ctx.logger.warn(`llm-openkodo: unusable replay state on assistant history; sending provider-neutral content (${reason})`);
    },
    // Configured thinking budgets are filtered/clamped instead of failing the
    // model; surface each distinct dropped setting once so a stale profile can
    // be fixed without per-request log spam.
    onModelWarning: (detail) => {
      const key = detail.model + "\0" + detail.reason;
      if (warnedModelSettings.has(key)) return;
      if (warnedModelSettings.size >= 64) warnedModelSettings.clear();
      warnedModelSettings.add(key);
      ctx.logger.warn(`llm-openkodo: model "${detail.model}": ${detail.reason}`);
    },
    // The credits of one finished response patch the account's cached reading, so
    // the pool balance moves between quota polls instead of waiting for one.
    onRequestCredits: (detail) => {
      const usage = ctx.get("openkodoUsage");
      usage?.recordRequestCredits?.(detail.ref, detail.credits);
    },
    // A model the gateway advertises but refuses to serve (503
    // `provider_not_configured`) is a standing fact, not a transient outage:
    // record it so the Settings listing explains it and the next request is not
    // retried as if the provider had simply hiccuped.
    onModelUnavailable: (detail) => {
      unavailableModels.set(detail.model, detail);
      ctx.logger.warn(`llm-openkodo: gateway cannot serve "${detail.model}": ${detail.reason}`);
    },
    // The same failure as structured facts: the console's provider status reads
    // them, and the log line keeps the parts a support ticket needs.
    onFailureFacts: (detail) => {
      lastFailure = { ...detail.facts, model: detail.model, code: detail.code, at: Date.now() };
      const parts = [
        `${detail.model}: ${detail.code}`,
        detail.facts.status === void 0 ? void 0 : `HTTP ${detail.facts.status}`,
        detail.facts.upstreamCode === void 0 ? void 0 : `code ${detail.facts.upstreamCode}`,
        detail.facts.requestId === void 0 ? void 0 : `request ${detail.facts.requestId}`,
        detail.facts.retryable ? "retryable" : "not retryable",
        detail.facts.accountScoped ? "account-scoped" : void 0,
        detail.facts.modelScoped ? "model-scoped" : void 0,
        detail.facts.providerUnavailable ? "provider unavailable" : void 0
      ].filter((part) => part !== void 0);
      ctx.logger.warn(`llm-openkodo: request failed (${parts.join("; ")})`);
    }
  };
  const adapter = new OpenKodoAdapter({ ...adapterOptions, catalog: (config2) => catalogs.forConfig(config2) });
  ctx.plugin(KodoModelsService, {
    catalog: () => catalogs.forConfig(current()),
    config: current,
    transport,
    resolveApiKey: (config2) => resolveApiKey(config2),
    onRefresh: refreshPickers,
    unavailable: () => unavailableModels
  });
  const pickerVisibilityOf = () => JSON.stringify([
    current().modelVisibility ?? {},
    current().modelLimits ?? {},
    current().modelProtocols ?? {},
    current().baseURL,
    current().proxyURL,
    current().showModelBadge !== false,
    resolveActiveKodoPlanCode(current())
  ]);
  let pickerVisibility = pickerVisibilityOf();
  const retryPolicyOf = () => JSON.stringify(current().retryPolicy ?? null);
  let retryPolicyKey = retryPolicyOf();
  const applyRoute = (configured) => {
    const active = current().enabled && configured;
    if (active && !registration) {
      try {
        registration = ctx.llm.registerAdapter([PROVIDER_ID], adapter);
        ctx.logger.info(`llm-openkodo: route "${PROVIDER_ID}" registered as ${DISPLAY_NAME}`);
      } catch (error) {
        ctx.logger.error(`llm-openkodo: not registering the "${PROVIDER_ID}" route (${String(error)})`);
      }
    } else if (!active && registration) {
      registration();
      registration = void 0;
      ctx.logger.info(`llm-openkodo: route "${PROVIDER_ID}" withdrawn`);
    }
  };
  let routeCheck = 0;
  let selectedRef = accountRefOf(current());
  const syncRoute = () => {
    const check = ++routeCheck;
    const config2 = current();
    accountManager.capture();
    const visibility = pickerVisibilityOf();
    const nextRetryPolicy = retryPolicyOf();
    const visibilityChanged = pickerVisibility !== visibility;
    const retryPolicyChanged = retryPolicyKey !== nextRetryPolicy;
    if (visibilityChanged) {
      pickerVisibility = visibility;
      refreshPickers();
    } else if (retryPolicyChanged) {
      registration?.replace([PROVIDER_ID]);
    }
    retryPolicyKey = nextRetryPolicy;
    const credentials = ctx.get("credentials");
    const selected = accountRefOf(config2);
    if (selected !== selectedRef) {
      selectedRef = selected;
      adapter.forgetRejectedKey(selected);
    }
    const refs = accountsOf(config2).map((account) => account.apiKeyEnv);
    if (!config2.enabled) {
      applyRoute(false);
      return;
    }
    if (credentials === void 0) {
      applyRoute(refs.some((ref) => {
        const value = launchEnvironmentOf(ctx).get(ref)?.value;
        if (!value) return false;
        try {
          return Boolean(assertUsableApiKey(value, name, ref));
        } catch {
          return false;
        }
      }));
      return;
    }
    const checkCredential = async (ref) => {
      const info = await credentials.describe(credentialRef2(ref));
      if (!info.configured) return false;
      try {
        return Boolean(await resolveApiKey({ ...config2, apiKeyEnv: ref }));
      } catch (error) {
        if (error instanceof LlmError4 && ["MISSING_CREDENTIAL", "INVALID_CREDENTIAL"].includes(error.code)) return false;
        throw error;
      }
    };
    let remaining = refs.length, usable = false, failed = false;
    if (remaining === 0) applyRoute(false);
    for (const ref of refs) void checkCredential(ref).then((configured) => {
      if (check !== routeCheck) return;
      usable ||= configured;
      if (usable) applyRoute(true);
    }).catch((error) => {
      failed = true;
      if (check === routeCheck) ctx.logger.error(`llm-openkodo: credential check failed; keeping the previous route state (${String(error)})`);
    }).finally(() => {
      remaining--;
      if (remaining === 0 && check === routeCheck && !usable && !failed) applyRoute(false);
    });
  };
  syncRoute();
  let undiscover = () => {
  };
  try {
    undiscover = ctx.llm.registerModelDiscovery(name, async (request, signal) => {
      if (request.provider !== PROVIDER_ID && !isOfficialEndpoint(request.baseURL)) {
        throw new LlmError4(
          "llm-openkodo discovers only OpenKodo endpoints; enter this provider's models by hand",
          "DISCOVERY_UNSUPPORTED"
        );
      }
      return discoverCatalogModels(catalogs.forConfig(current()), signal);
    });
  } catch (error) {
    ctx.logger.error(`llm-openkodo: not registering model discovery for "${name}" (${String(error)})`);
  }
  ctx.effect(() => () => {
    registration?.();
    registration = void 0;
    undiscover();
    return adapter.dispose().then(() => {
    });
  });
  installHostSettings(ctx);
  ctx.on("loader/volatile-update", syncRoute);
  ctx.inject(["credentials"], (credentialsCtx) => {
    credentialsCtx.on("credentials/reference-updated", (ref) => {
      adapter.forgetRejectedKey(ref);
      if (accountsOf(current()).some((account) => account.apiKeyEnv === ref)) {
        accountManager.credentialChanged();
        syncRoute();
      }
    });
    syncRoute();
  });
}
function registerKodoRemotes(ctx) {
  ctx.inject(["typert"], (scope) => {
    scope.effect(() => {
      try {
        return scope.typert.register({
          package: kodoRemote.package,
          face: "host",
          schemas: [],
          model: { services: [], events: [], objects: [] },
          invocations: kodoRemote.descriptors
        });
      } catch (error) {
        scope.logger.error(`llm-openkodo: not registering the typert remotes (${String(error)})`);
        return () => {
        };
      }
    });
  });
}
function isOfficialEndpoint(raw) {
  try {
    if (raw === void 0) return false;
    return ["api.openkodo.ai", "api.openkodo.dev"].includes(new URL(raw).hostname);
  } catch {
    return false;
  }
}
export {
  Config,
  DEFAULT_BASE_URL,
  DISPLAY_NAME,
  NS,
  OpenKodoAdapter,
  OpenKodoCatalog,
  PROVIDER_ID,
  PlainConfig,
  apply,
  assertBaseURL,
  assertProxyURL,
  discoverCatalogModels,
  inject,
  name,
  readLiveModelIds,
  registerKodoRemotes
};
