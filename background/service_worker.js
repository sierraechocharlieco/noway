importScripts('../shared/auto.js', 'auto-training.js');

let debugEnabled = false;
let debugLoaded = false;
let storageRestricted = false;

function debugLog(entry) {
  if (!debugEnabled) return;
  const record = { source: 'sw', time: Date.now(), ...entry };
  console.log('[No Way!]', JSON.stringify(record));
}

const STORE_KEY = 'noWayRulesV1';
const DEBUG_KEY = 'noWayDebug';
const SCHEMA_VERSION = 1;
const MAIN_SCRIPT = 'content/guard-main.js';
const CONTROLLER_SCRIPT = 'content/guard-controller.js';
const SCRIPT_PREFIX = 'noway';

const LINKEDIN_STARTER_RULES = [
  {
    id: 'starter-linkedin-reactions',
    actionKey: 'like',
    label: 'LinkedIn reactions',
    confidence: 0.95,
    match: {
      selectors: [
        'button[aria-label*="React Like"]',
        'button[aria-label*="React "]',
        'button[aria-label*="React"]',
        'button[aria-label*="Reaction"]',
        'button[aria-label*="Like" i]',
        'button[aria-label*="Unlike" i]',
        'button[aria-label*="Unreact" i]',
        '[role="button"][aria-label*="React "]',
        '[role="button"][aria-label*="React"]',
        '[role="button"][aria-label*="Reaction"]',
        '[role="button"][aria-label*="Like" i]',
        '[role="button"][aria-label*="Unlike" i]',
        '[role="button"][aria-label*="Unreact" i]',
        '[role="menuitem"][aria-label*="React "]',
        '[role="menuitem"][aria-label*="React"]',
        '[role="menuitem"][aria-label*="Reaction"]',
        '[role="menuitem"][aria-label*="Like" i]',
        '[role="menuitem"][aria-label*="Unlike" i]',
        '[role="menuitem"][aria-label*="Unreact" i]',
        'button[aria-label*="Reaction button state"]',
        '[role="button"][aria-label*="Reaction button state"]',
        '[role="menuitem"][aria-label*="Reaction button state"]',
        'svg[aria-label*="Reaction button state"]',
        'button[aria-label="Open reactions menu"]',
        '[role="button"][aria-label="Open reactions menu"]',
        'button[aria-label*="Unreact"]',
        '[role="button"][aria-label*="Unreact"]',
        'button.reactions-react-button',
        'button[aria-label="Like"]',
        'button[aria-label="Celebrate"]',
        'button[aria-label="Support"]',
        'button[aria-label="Love"]',
        'button[aria-label="Insightful"]',
        'button[aria-label="Funny"]',
        '[role="button"][aria-label="Like"]',
        '[role="button"][aria-label="Celebrate"]',
        '[role="button"][aria-label="Support"]',
        '[role="button"][aria-label="Love"]',
        '[role="button"][aria-label="Insightful"]',
        '[role="button"][aria-label="Funny"]',
        '[role="menuitem"][aria-label="Like"]',
        '[role="menuitem"][aria-label="Celebrate"]',
        '[role="menuitem"][aria-label="Support"]',
        '[role="menuitem"][aria-label="Love"]',
        '[role="menuitem"][aria-label="Insightful"]',
        '[role="menuitem"][aria-label="Funny"]',
        'button[aria-label*="Like"][aria-label*="comment"]',
        'button[aria-label*="React"][aria-label*="comment"]',
        'button[aria-label*="Reaction"][aria-label*="comment"]',
      ],
      textLabels: [
        'like',
        'unlike',
        'react',
        'unreact',
        'reaction',
        'celebrate',
        'support',
        'love',
        'insightful',
        'funny',
        'favorite',
        'favourite',
        'heart',
        'star',
        'upvote',
        'downvote',
        'clap',
        'applaud',
        'cheer',
      ],
    },
  },
  {
    id: 'starter-linkedin-comments',
    actionKey: 'comment',
    label: 'LinkedIn comments and replies',
    confidence: 0.95,
    match: {
      selectors: [
        'button[aria-label="Comment"]',
        'button[aria-label="Post comment"]',
        'button[aria-label="Add comment"]',
        'button.comments-comment-box__submit-button',
        'button[aria-label*="Reply"]',
      ],
      textLabels: ['comment', 'post comment', 'add comment', 'reply'],
    },
  },
  {
    id: 'starter-linkedin-sharing',
    actionKey: 'share',
    label: 'LinkedIn reposts and shares',
    confidence: 0.95,
    match: {
      selectors: [
        'button[aria-label*="Repost"]',
        'button[aria-label="Share via other options"]',
        '.social-reshare-button',
      ],
      textLabels: ['repost', 'share'],
    },
  },
  {
    id: 'starter-linkedin-messages',
    actionKey: 'message',
    label: 'LinkedIn private messages',
    confidence: 0.95,
    match: {
      selectors: [
        'button[aria-label="Send in a private message"]',
        'button[aria-label*="Send in a private"]',
        'button.msg-form__send-button',
        'button[aria-label="Send"]',
        '.msg-form [contenteditable="true"]',
        '.msg-form__contenteditable',
        '[contenteditable="true"][aria-label*="message" i]',
        '[contenteditable="true"][aria-label*="Write a message" i]',
        'form.msg-form',
        'form[class*="msg-form"]',
      ],
      textLabels: ['send', 'message'],
    },
  },
  {
    id: 'starter-linkedin-network',
    actionKey: 'connect',
    label: 'LinkedIn network changes',
    confidence: 0.95,
    match: {
      selectors: [
        'button[aria-label*="Connect"]',
        'button[aria-label*="Follow"]',
        '[role="button"][aria-label*="Follow"]',
      ],
      textLabels: ['connect', 'follow'],
    },
  },
  {
    id: 'starter-linkedin-profile-actions',
    actionKey: 'profile-action',
    label: 'LinkedIn profile actions',
    confidence: 0.9,
    match: {
      selectors: [
        'button[aria-label="Message"]',
        'button[aria-label*=" Message"]',
        'a[aria-label="Message"]',
        '[role="button"][aria-label="Message"]',
        'button[aria-label*="Endorse"]',
        'button[aria-label*="Send InMail"]',
        'button[aria-label*="Send now"]',
        'button[aria-label="Save"]',
        '[role="button"][aria-label="Save"]',
      ],
      textLabels: ['message', 'endorse', 'save'],
    },
  },
];

addChromeListener(chrome.runtime.onInstalled, () => {
  serializeWork(bootExtension).catch((error) => console.error('[No Way!]', error));
});

addChromeListener(chrome.runtime.onStartup, () => {
  serializeWork(bootExtension).catch((error) => console.error('[No Way!]', error));
});

addChromeListener(chrome.permissions?.onAdded, (permissions) => {
  if (!permissions.origins?.length) return;
  serializeWork(syncRegisteredContentScripts).catch((error) => console.error('[No Way!]', error));
});

addChromeListener(chrome.permissions?.onRemoved, (permissions) => {
  if (!permissions.origins?.length) return;
  serializeWork(handleRemovedHostPermissions).catch((error) => console.error('[No Way!]', error));
});

addChromeListener(chrome.tabs?.onActivated, (activeInfo) => {
  if (!activeInfo?.tabId) return;
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (chrome.runtime.lastError) return;
    const page = parsePageUrl(tab.url);
    if (!page) return;
    getStore().then((store) => {
      const originState = store.origins[page.origin];
      if (!originState) return;
      if (!originState.trainingEnabled && !originState.protectionEnabled) return;
      return syncTabState(activeInfo.tabId, page.origin);
    }).catch((error) => console.error('[No Way!]', error));
  });
});

addChromeListener(chrome.tabs?.onUpdated, (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  const page = parsePageUrl(tab.url);
  if (!page) return;
  const storePromise = getStore();
  storePromise.then((store) => {
    const originState = store.origins[page.origin];
    if (!originState) return;
    if (!originState.trainingEnabled && !originState.protectionEnabled) return;
    syncTabState(tabId, page.origin).catch((error) => console.error('[No Way!]', error));
  }).catch((error) => console.error('[No Way!]', error));
});


addChromeListener(chrome.runtime.onMessage, (message, sender, sendResponse) => {
  const work = () => handleMessage(message, sender);
  (message?.type === 'NOWAY_AUTO_CLASSIFY' ? work() : serializeWork(work))
    .then(sendResponse)
    .catch((error) => {
      console.error('[No Way!]', error);
      sendResponse({ ok: false, error: error.message || String(error) });
    });
  return true;
});

function addChromeListener(event, handler) {
  if (event && typeof event.addListener === 'function') {
    event.addListener(handler);
  }
}

async function bootExtension() {
  await restrictStorageToTrustedContexts();
  await loadDebugFlag();
  await loadAutoStore();
  await ensureStore();
  await syncRegisteredContentScripts();
}

async function loadDebugFlag(force = false) {
  if (debugLoaded && !force) return debugEnabled;
  try {
    const data = await chrome.storage.local.get(DEBUG_KEY);
    debugEnabled = Boolean(data[DEBUG_KEY]);
    debugLoaded = true;
  } catch (_) {
    debugEnabled = false;
  }
  return debugEnabled;
}

addChromeListener(chrome.storage?.onChanged, (changes, area) => {
  if (area !== 'local') return;
  if (Object.prototype.hasOwnProperty.call(changes, DEBUG_KEY)) {
    debugEnabled = Boolean(changes[DEBUG_KEY].newValue);
    debugLoaded = true;
  }
});

async function restrictStorageToTrustedContexts() {
  if (storageRestricted) return;
  try {
    await chrome.storage.local.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' });
    storageRestricted = true;
  } catch (error) {
    console.warn('[No Way!] Could not restrict storage access:', error.message);
  }
}

async function handleMessage(message = {}, sender = {}) {
  await restrictStorageToTrustedContexts();
  await loadDebugFlag();
  await loadAutoStore();
  const contentMessages = ['NOWAY_GET_PAGE_STATE', 'NOWAY_CREATE_RULE', 'NOWAY_ALWAYS_ALLOW_RULE',
    'NOWAY_RECORD_HIT', 'NOWAY_AUTO_CLASSIFY', 'NOWAY_AUTO_COMMIT'];
  if (!contentMessages.includes(message.type) && !trustedExtensionSender(sender)) throw new Error('Extension UI required.');
  switch (message.type) {
    case 'NOWAY_GET_POPUP_STATE':
      return getPopupState(message.tabUrl, message.tabId);
    case 'NOWAY_AUTO_CLASSIFY':
      return classifyAuto(message, sender);
    case 'NOWAY_AUTO_COMMIT':
      return commitAuto(message, sender);
    case 'NOWAY_SET_AUTO':
      return setAutoStrategy(message.origin, Boolean(message.enabled), message.tabId);
    case 'NOWAY_RETRAIN_AUTO':
      return retrainAuto(message.origin);
    case 'NOWAY_SET_ORIGIN_FLAGS':
      return setOriginFlags(message.origin, {
        trainingEnabled: message.trainingEnabled,
        protectionEnabled: message.protectionEnabled,
        protectionAllowOnce: message.protectionAllowOnce,
      }, message.tabId);
    case 'NOWAY_GET_PAGE_STATE':
      return getPageStateForSender(sender);
    case 'NOWAY_CREATE_RULE':
      return createRuleForSender(sender, message.candidate);
    case 'NOWAY_ALWAYS_ALLOW_RULE':
      return allowRuleForSender(sender, message.candidate);
    case 'NOWAY_RECORD_HIT':
      return recordRuleHitForSender(sender, message.ruleId);
    case 'NOWAY_EXPORT_RULES':
      return exportRules(message.origins);
    case 'NOWAY_IMPORT_RULES':
      return importRules(message.payload);
    case 'NOWAY_GET_RULES':
      return getRulesView();
    case 'NOWAY_UPDATE_RULE':
      return updateRule(message.origin, message.ruleId, message.changes);
    case 'NOWAY_DELETE_RULE':
      return deleteRule(message.origin, message.ruleId);
    case 'NOWAY_DELETE_RULES':
      return deleteRules(message.items);
    case 'NOWAY_SET_DEBUG_FLAG':
      return setDebugFlag(Boolean(message.enabled));
    default:
      return { ok: false, error: `Unknown message type: ${String(message.type || '')}` };
  }
}

async function setDebugFlag(enabled) {
  debugEnabled = enabled;
  debugLoaded = true;
  await chrome.storage.local.set({ [DEBUG_KEY]: enabled });
  await broadcastStateToAllGuardedTabs();
  return { ok: true, debugEnabled };
}

async function broadcastStateToAllGuardedTabs() {
  try {
    const store = await getStore();
    const origins = Object.entries(store.origins).filter(([, originState]) => (
      originState.trainingEnabled || originState.protectionEnabled
    ));
    await Promise.all(origins.map(([origin]) => refreshOriginTabs(origin)));
  } catch (_) {}
}

async function getPopupState(tabUrl, tabId) {
  const page = parsePageUrl(tabUrl);
  if (!page) {
    return { ok: true, supported: false, origin: '', hostname: '', permissionGranted: false };
  }

  const store = await getStore();
  let originState = store.origins[page.origin];
  if (!originState && hasStarterRules(page.origin)) {
    originState = ensureOriginState(store, page.origin);
    applyStarterRules(originState, page.origin);
    await setStore(store);
  }

  const tab = tabId ? await chrome.tabs.get(tabId).catch(() => null) : null;
  return {
    ok: true,
    auto: autoRuntimeState(page.origin, originState || createOriginState(), tab?.windowId),
    supported: true,
    origin: page.origin,
    hostname: page.hostname,
    permissionGranted: await hasHostPermission(page.origin),
    originState: sanitizeOriginState(originState || createOriginState()),
    debugEnabled,
  };
}

async function setOriginFlags(origin, flags, tabId) {
  assertOrigin(origin);

  if ((flags.trainingEnabled || flags.protectionEnabled) && !await hasHostPermission(origin)) {
    throw new Error(`No Way! does not have access to ${origin}`);
  }

  const store = await getStore();
  const originState = ensureOriginState(store, origin);
  applyStarterRules(originState, origin);

  if (typeof flags.trainingEnabled === 'boolean') {
    originState.trainingEnabled = flags.trainingEnabled;
  }
  if (typeof flags.protectionEnabled === 'boolean') {
    originState.protectionEnabled = flags.protectionEnabled;
  }
  if (typeof flags.protectionAllowOnce === 'boolean') {
    originState.protectionAllowOnce = flags.protectionAllowOnce;
  }
  originState.updatedAt = nowIso();

  await setStore(store);
  await syncOriginContentScripts(origin, originState);
  const tabSyncResults = await refreshOriginTabs(origin, {
    fallbackTabId: tabId,
  });

  return {
    ok: true,
    originState: sanitizeOriginState(originState),
    auto: autoRuntimeState(origin, originState, (tabId ? await chrome.tabs.get(tabId).catch(() => null) : null)?.windowId),
    permissionGranted: await hasHostPermission(origin),
    tabSyncResults,
  };
}

async function getPageStateForSender(sender) {
  const page = parsePageUrl(sender.url || sender.tab?.url);
  if (!page || !await hasHostPermission(page.origin)) {
    debugLog({ stage: 'pageState', origin: page?.origin || '', granted: false });
    return pageState(null, null);
  }
  debugLog({ stage: 'pageState', origin: page.origin, granted: true });

  const store = await getStore();
  const originState = ensureOriginState(store, page.origin);
  const changed = applyStarterRules(originState, page.origin);
  if (changed) await setStore(store);

  return pageState(page.origin, originState, sender.tab?.windowId);
}

async function createRuleForSender(sender, candidate) {
  const page = parsePageUrl(sender.url || sender.tab?.url);
  if (!page || !await hasHostPermission(page.origin)) {
    throw new Error('Cannot create a rule without page access.');
  }
  debugLog({ stage: 'createRule', origin: page.origin, actionKey: candidate?.actionKey, label: candidate?.label });

  const normalized = normalizeCandidate(candidate);
  if (!normalized) throw new Error('Invalid training candidate.');

  const store = await getStore();
  const originState = ensureOriginState(store, page.origin);
  applyStarterRules(originState, page.origin);

  const duplicate = findDuplicateRule(originState.rules, normalized);
  const timestamp = nowIso();
  if (duplicate) {
    duplicate.kind = 'block';
    duplicate.enabled = true;
    duplicate.updatedAt = timestamp;
    duplicate.hitCount = duplicate.hitCount || 0;
  } else {
    originState.rules.push({
      id: createRuleId(),
      source: 'learned',
      kind: 'block',
      enabled: true,
      actionKey: normalized.actionKey,
      label: normalized.label,
      match: normalized.match,
      confidence: normalized.confidence,
      createdAt: timestamp,
      updatedAt: timestamp,
      hitCount: 0,
    });
  }

  originState.updatedAt = timestamp;
  await setStore(store);
  await refreshOriginTabs(page.origin);

  return { ...pageState(page.origin, originState, sender.tab?.windowId),
    savedRuleId: duplicate?.id || originState.rules[originState.rules.length - 1].id };
}

async function allowRuleForSender(sender, candidate) {
  const page = parsePageUrl(sender.url || sender.tab?.url);
  if (!page || !await hasHostPermission(page.origin)) {
    throw new Error('Cannot create a rule without page access.');
  }
  debugLog({ stage: 'allowRule', origin: page.origin, actionKey: candidate?.actionKey, label: candidate?.label });

  const normalized = normalizeCandidate(candidate);
  if (!normalized) throw new Error('Invalid training candidate.');

  const store = await getStore();
  const originState = ensureOriginState(store, page.origin);
  applyStarterRules(originState, page.origin);

  const duplicate = findDuplicateRule(originState.rules, normalized);
  const timestamp = nowIso();
  if (duplicate) {
    duplicate.kind = 'allow';
    duplicate.enabled = true;
    duplicate.updatedAt = timestamp;
  } else {
    originState.rules.push({
      id: createRuleId(),
      source: 'learned',
      kind: 'allow',
      enabled: true,
      actionKey: normalized.actionKey,
      label: normalized.label,
      match: normalized.match,
      confidence: normalized.confidence,
      createdAt: timestamp,
      updatedAt: timestamp,
      hitCount: 0,
    });
  }

  originState.updatedAt = timestamp;
  await setStore(store);
  await refreshOriginTabs(page.origin);

  return pageState(page.origin, originState, sender.tab?.windowId);
}

async function recordRuleHitForSender(sender, ruleId) {
  const page = parsePageUrl(sender.url || sender.tab?.url);
  if (!page || !ruleId || !await hasHostPermission(page.origin)) return { ok: true };

  const store = await getStore();
  const originState = store.origins[page.origin];
  const rule = originState?.rules?.find((item) => item.id === ruleId);
  if (!rule) return { ok: true };

  rule.hitCount = (rule.hitCount || 0) + 1;
  rule.updatedAt = nowIso();
  await setStore(store);
  return { ok: true };
}

async function exportRules(originsFilter) {
  const store = await getStore();
  let origins = store.origins;

  if (Array.isArray(originsFilter) && originsFilter.length) {
    const wanted = new Set(originsFilter);
    origins = Object.fromEntries(
      Object.entries(store.origins).filter(([origin]) => wanted.has(origin))
    );
    if (!Object.keys(origins).length) {
      throw new Error('No matching origins to export.');
    }
  }

  return {
    ok: true,
    payload: {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowIso(),
      origins,
    },
  };
}

async function importRules(payload) {
  const imported = normalizeImportPayload(payload);
  const store = await getStore();
  const touchedOrigins = new Set();

  for (const [origin, incomingState] of Object.entries(imported.origins)) {
    const originState = ensureOriginState(store, origin);
    autoStore.origins[origin] = { ...autoSettings(origin), strategy: 'manual' };
    originState.trainingEnabled = Boolean(incomingState.trainingEnabled);
    originState.protectionEnabled = Boolean(incomingState.protectionEnabled);
    originState.protectionAllowOnce = Boolean(incomingState.protectionAllowOnce);
    originState.deletedStarterRuleIds = incomingState.deletedStarterRuleIds;
    originState.updatedAt = nowIso();

    const existingById = new Map(originState.rules.map((rule) => [rule.id, rule]));
    for (const incomingRule of incomingState.rules) {
      existingById.set(incomingRule.id, incomingRule);
      delete autoStore.ruleProvenance[`${origin}|${incomingRule.id}`];
    }
    originState.rules = [...existingById.values()];
    removeDeletedStarterRules(originState);
    applyStarterRules(originState, origin);
    touchedOrigins.add(origin);
  }

  await saveAutoStore();
  await setStore(store);
  await syncRegisteredContentScripts();
  await Promise.all([...touchedOrigins].map((origin) => refreshOriginTabs(origin)));
  return getRulesView();
}

async function getRulesView() {
  const store = await getStore();
  const origins = {};
  for (const [origin, originState] of Object.entries(store.origins)) {
    const sanitized = sanitizeOriginState(originState);
    origins[origin] = {
      ...sanitized,
      permissionGranted: await hasHostPermission(origin),
      auto: autoSettings(origin),
      rules: sanitized.rules.map((rule) => {
        const provenance = autoStore?.ruleProvenance[`${origin}|${rule.id}`];
        return { ...rule, autoLearned: Boolean(provenance),
          autoDetector: provenance?.detector === 'nano' ? 'nano' : provenance?.detector === 'heuristic' ? 'heuristic' : null };
      }),
    };
  }

  return { ok: true, schemaVersion: SCHEMA_VERSION, origins };
}

async function updateRule(origin, ruleId, changes = {}) {
  assertOrigin(origin);
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw new Error('Rule changes must be a JSON object.');
  const allowedKeys = new Set([
    'enabled', 'kind', 'label', 'actionKey', 'match', 'confidence',
    'id', 'source', 'createdAt', 'updatedAt', 'hitCount', 'autoLearned', 'autoDetector',
  ]);
  const unknownKeys = Object.keys(changes).filter((key) => !allowedKeys.has(key));
  if (unknownKeys.length) throw new Error(`Unknown rule field: ${unknownKeys[0]}`);

  const store = await getStore();
  const rule = store.origins[origin]?.rules?.find((item) => item.id === ruleId);
  if (!rule) throw new Error('Rule not found.');

  const originalRule = structuredClone(rule);
  if (Object.prototype.hasOwnProperty.call(changes, 'enabled')) {
    if (typeof changes.enabled !== 'boolean') throw new Error('Rule enabled must be true or false.');
    rule.enabled = changes.enabled;
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'kind')) {
    if (changes.kind !== 'allow' && changes.kind !== 'block') throw new Error('Rule kind must be "block" or "allow".');
    if (rule.source === 'starter' && changes.kind !== 'block') {
      throw new Error('Starter rules can only be Block. Delete the starter or add a learned Allow rule.');
    }
    rule.kind = changes.kind;
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'label')) {
    const label = cleanString(changes.label, 120);
    if (!label) throw new Error('Rule label cannot be empty.');
    rule.label = label;
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'actionKey')) {
    const actionKey = cleanString(changes.actionKey, 60);
    if (!actionKey) throw new Error('Rule actionKey cannot be empty.');
    rule.actionKey = actionKey;
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'match')) {
    if (!changes.match || typeof changes.match !== 'object' || Array.isArray(changes.match)) {
      throw new Error('Rule match must be a JSON object.');
    }
    const nextMatch = sanitizeMatch(changes.match);
    if (!nextMatch.selectors.length && !nextMatch.labelNorm && !nextMatch.textLabels.length && !nextMatch.autoEvidence) {
      throw new Error('Rule match must include at least one selector, label, or evidence.');
    }
    rule.match = nextMatch;
  }
  if (typeof changes.confidence === 'number') {
    rule.confidence = clamp(changes.confidence, 0.1, 0.99);
  }

  rule.updatedAt = nowIso();
  await setStore(store);
  if (changes.enabled === false) await suppressAutoRule(origin, originalRule);
  await refreshOriginTabs(origin);
  return getRulesView();
}

async function deleteRule(origin, ruleId) {
  return deleteRules([{ origin, ruleId }]);
}

async function deleteRules(items = []) {
  if (!Array.isArray(items) || !items.length) throw new Error('No rules selected.');

  const store = await getStore();
  const touchedOrigins = new Set();
  const removedRules = [];
  const timestamp = nowIso();
  let deletedCount = 0;

  for (const item of items) {
    const origin = item?.origin;
    const ruleId = item?.ruleId;
    assertOrigin(origin);

    const originState = store.origins[origin];
    if (!originState) continue;
    const removedRule = originState.rules.find((rule) => rule.id === ruleId);
    if (!removeRuleFromOrigin(originState, ruleId)) continue;
    if (removedRule) removedRules.push({ origin, rule: removedRule });

    originState.updatedAt = timestamp;
    touchedOrigins.add(origin);
    deletedCount += 1;
  }

  if (!deletedCount) throw new Error('Rule not found.');

  await setStore(store);
  if (removedRules.length) {
    for (const { origin, rule } of removedRules) {
      await suppressAutoRule(origin, rule, true, false);
    }
    await saveAutoStore();
  }
  await Promise.all([...touchedOrigins].map((origin) => refreshOriginTabs(origin)));
  return getRulesView();
}

async function handleRemovedHostPermissions() {
  // This event can be the one that wakes the worker, before anything loaded the auto store.
  await loadAutoStore();
  const store = await getStore();
  let changed = false;
  const revoked = [];
  // Chrome may report wildcard host grants, or a host without an origin's port.
  // Recheck the actual grant rather than treating the removed pattern as a URL.
  for (const [origin, originState] of Object.entries(store.origins)) {
    const alreadyOff = !originState.trainingEnabled && !originState.protectionEnabled
      && !originState.protectionAllowOnce && autoSettings(origin).strategy === 'manual';
    if (alreadyOff || await hasHostPermission(origin)) continue;

    autoStore.origins[origin] = { ...autoSettings(origin), strategy: 'manual' };
    store.origins[origin].trainingEnabled = false;
    store.origins[origin].protectionEnabled = false;
    store.origins[origin].protectionAllowOnce = false;
    store.origins[origin].updatedAt = nowIso();
    changed = true;
    revoked.push(origin);
  }

  if (changed) { await saveAutoStore(); await setStore(store); }
  await syncRegisteredContentScripts();
  await Promise.all(revoked.map((origin) => refreshOriginTabs(origin)));
  await broadcastStateToAllGuardedTabs();
}

async function syncRegisteredContentScripts() {
  const registered = await chrome.scripting.getRegisteredContentScripts();
  const ids = registered
    .map((script) => script.id)
    .filter((id) => id.startsWith(`${SCRIPT_PREFIX}-`));

  if (ids.length) await chrome.scripting.unregisterContentScripts({ ids });

  const store = await getStore();
  for (const [origin, originState] of Object.entries(store.origins)) {
    await syncOriginContentScripts(origin, originState);
  }
}

async function syncOriginContentScripts(origin, originState) {
  const ids = contentScriptIds(origin);
  try {
    await chrome.scripting.unregisterContentScripts({ ids: Object.values(ids) });
  } catch (_) {}

  if (!originState.trainingEnabled && !originState.protectionEnabled) return;
  if (!await hasHostPermission(origin)) return;

  await chrome.scripting.registerContentScripts([
    {
      id: ids.main,
      matches: [matchPatternFromOrigin(origin)],
      js: ['shared/auto.js', MAIN_SCRIPT],
      runAt: 'document_start',
      world: 'MAIN',
      allFrames: true,
      persistAcrossSessions: true,
    },
    {
      id: ids.controller,
      matches: [matchPatternFromOrigin(origin)],
      js: ['shared/brand.js', CONTROLLER_SCRIPT],
      runAt: 'document_start',
      world: 'ISOLATED',
      allFrames: true,
      persistAcrossSessions: true,
    },
  ]);
}

async function injectIntoTab(tabId) {
  try {
    debugLog({ stage: 'inject', tabId });
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['shared/auto.js', MAIN_SCRIPT],
      world: 'MAIN',
    });
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['shared/brand.js', CONTROLLER_SCRIPT],
      world: 'ISOLATED',
    });
    debugLog({ stage: 'inject', tabId, result: 'ok' });
  } catch (error) {
    debugLog({ stage: 'inject', tabId, result: 'error', error: error.message });
    console.warn('[No Way!] Could not inject into current tab:', error.message);
  }
}

async function syncTabState(tabId, origin, retries = 3) {
  await loadDebugFlag();
  await loadAutoStore();
  const store = await getStore();
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  const granted = await hasHostPermission(origin);
  const state = granted ? pageState(origin, store.origins[origin] || createOriginState(), tab?.windowId) : pageState(null, null);
  let injected = false;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const pong = await pingTab(tabId);
    if (!pong) {
      if (!granted) return { tabId, ok: true, injected: false };
      debugLog({ stage: 'syncTabState', tabId, attempt, result: 'ping-miss' });
      try {
        await injectIntoTab(tabId);
        injected = true;
        // Give scripts a moment to initialise before pushing state
        await new Promise((r) => setTimeout(r, 120));
      } catch (error) {
        debugLog({ stage: 'syncTabState', tabId, attempt, result: 'inject-error', error: error.message });
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        return { tabId, ok: false, injected };
      }
    }

    try {
      await chrome.tabs.sendMessage(tabId, { type: 'NOWAY_STATE_CHANGED', state });
      debugLog({ stage: 'syncTabState', tabId, attempt, result: 'ok', injected });
      return { tabId, ok: true, injected };
    } catch (error) {
      debugLog({ stage: 'syncTabState', tabId, attempt, result: 'send-error', error: error.message });
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      return { tabId, ok: false, injected };
    }
  }

  return { tabId, ok: false, injected };
}

async function pingTab(tabId, timeoutMs = 400) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), timeoutMs);
    chrome.tabs.sendMessage(tabId, { type: 'NOWAY_PING' }, (response) => {
      clearTimeout(timer);
      if (chrome.runtime.lastError) {
        resolve(false);
      } else {
        resolve(Boolean(response?.type === 'NOWAY_PONG'));
      }
    });
  });
}

async function refreshOriginTabs(origin, options = {}) {
  try {
    const tabs = await chrome.tabs.query({ url: matchPatternFromOrigin(origin) });
    const tabIds = new Set(tabs.map((tab) => tab.id).filter(Boolean));
    if (options.fallbackTabId) tabIds.add(options.fallbackTabId);

    const results = await Promise.all([...tabIds].map((tabId) => syncTabState(tabId, origin)));
    // Granted cross-origin frames may live inside tabs with a different top origin.
    const otherTabs = await chrome.tabs.query({});
    await Promise.all(otherTabs.filter((tab) => !tabIds.has(tab.id)).map((tab) =>
      chrome.tabs.sendMessage(tab.id, { type: 'NOWAY_STATE_CHANGED', changedOrigin: origin }).catch(() => {})));
    // Extension documents do not receive tabs.sendMessage (content scripts do).
    chrome.runtime.sendMessage({ type: 'NOWAY_STATE_CHANGED', changedOrigin: origin }).catch(() => {});
    return results;
  } catch (_) {
    return [];
  }
}

function pageState(origin, originState, windowId) {
  if (!origin || !originState) {
    return {
      ok: true,
      origin: '',
      trainingEnabled: false,
      protectionEnabled: false,
      protectionAllowOnce: false,
      rules: [],
      debugEnabled,
    };
  }

  const rules = originState.rules
    .filter((rule) => rule.enabled && (originState.trainingEnabled || originState.protectionEnabled))
    .map(sanitizeRuleForContent);

  return {
    ok: true,
    origin,
    auto: autoRuntimeState(origin, originState, windowId),
    trainingEnabled: Boolean(originState.trainingEnabled),
    protectionEnabled: Boolean(originState.protectionEnabled),
    protectionAllowOnce: Boolean(originState.protectionAllowOnce),
    rules,
    debugEnabled,
  };
}

function sanitizeRuleForContent(rule) {
  return {
    id: rule.id,
    source: rule.source === 'starter' ? 'starter' : 'learned',
    enabled: Boolean(rule.enabled),
    kind: rule.kind === 'allow' ? 'allow' : 'block',
    actionKey: String(rule.actionKey || ''),
    label: String(rule.label || 'Blocked action'),
    match: sanitizeMatch(rule.match),
  };
}

function sanitizeOriginState(originState) {
  const rules = Array.isArray(originState.rules) ? originState.rules : [];
  return {
    trainingEnabled: Boolean(originState.trainingEnabled),
    protectionEnabled: Boolean(originState.protectionEnabled),
    protectionAllowOnce: Boolean(originState.protectionAllowOnce),
    deletedStarterRuleIds: sanitizeStringArray(originState.deletedStarterRuleIds, 200, 120),
    rules: rules.map((rule) => ({
      id: rule.id,
      source: rule.source || 'learned',
      kind: rule.kind === 'allow' ? 'allow' : 'block',
      enabled: Boolean(rule.enabled),
      actionKey: rule.actionKey || '',
      label: rule.label || 'Blocked action',
      match: sanitizeMatch(rule.match),
      confidence: Number(rule.confidence || 0),
      createdAt: rule.createdAt || '',
      updatedAt: rule.updatedAt || '',
      hitCount: Number(rule.hitCount || 0),
    })),
    updatedAt: originState.updatedAt || '',
  };
}

function ensureOriginState(store, origin) {
  assertOrigin(origin);
  if (!store.origins[origin] || typeof store.origins[origin] !== 'object') {
    store.origins[origin] = createOriginState();
  }
  const originState = store.origins[origin];
  originState.trainingEnabled = Boolean(originState.trainingEnabled);
  originState.protectionEnabled = Boolean(originState.protectionEnabled);
  originState.protectionAllowOnce = Boolean(originState.protectionAllowOnce);
  originState.rules = Array.isArray(originState.rules) ? originState.rules : [];
  for (const rule of originState.rules) inflateRuleKind(rule);
  originState.deletedStarterRuleIds = sanitizeStringArray(originState.deletedStarterRuleIds, 200, 120);
  originState.updatedAt = originState.updatedAt || nowIso();
  return originState;
}

// Backfill kind on rules that pre-date the field. Any learned rule that was
// stored as disabled was the old broken "Always allow" path; revive it as an
// enabled allow rule so the user's intent is honoured. Also strips legacy
// metadata so rules remain pattern-only.
function inflateRuleKind(rule) {
  if (!rule || typeof rule !== 'object') return;
  if (rule.kind !== 'allow' && rule.kind !== 'block') {
    if (rule.source !== 'starter' && rule.enabled === false) {
      rule.kind = 'allow';
      rule.enabled = true;
    } else {
      rule.kind = 'block';
    }
  }
  if ('classifier' in rule) delete rule.classifier;
}

function createOriginState() {
  return {
    trainingEnabled: false,
    protectionEnabled: false,
    protectionAllowOnce: false,
    rules: [],
    deletedStarterRuleIds: [],
    updatedAt: nowIso(),
  };
}

function hasStarterRules(origin) {
  return origin === 'https://www.linkedin.com';
}

function applyStarterRules(originState, origin) {
  if (!hasStarterRules(origin)) return false;

  let changed = false;
  const existing = new Set(originState.rules.map((rule) => rule.id));
  const deleted = new Set(sanitizeStringArray(originState.deletedStarterRuleIds, 200, 120));
  originState.deletedStarterRuleIds = [...deleted];
  for (const template of LINKEDIN_STARTER_RULES) {
    if (deleted.has(template.id)) continue;
    if (existing.has(template.id)) continue;
    const timestamp = nowIso();
    originState.rules.push({
      ...template,
      source: 'starter',
      kind: 'block',
      enabled: true,
      match: sanitizeMatch(template.match),
      createdAt: timestamp,
      updatedAt: timestamp,
      hitCount: 0,
    });
    changed = true;
  }

  return changed;
}

function removeRuleFromOrigin(originState, ruleId) {
  const id = cleanString(ruleId, 120);
  if (!id) return false;

  originState.rules = Array.isArray(originState.rules) ? originState.rules : [];
  const rule = originState.rules.find((item) => item.id === id);
  if (!rule) return false;

  if (rule.source === 'starter') {
    const deleted = new Set(sanitizeStringArray(originState.deletedStarterRuleIds, 200, 120));
    deleted.add(id);
    originState.deletedStarterRuleIds = [...deleted].slice(0, 200);
  }

  originState.rules = originState.rules.filter((item) => item.id !== id);
  return true;
}

function removeDeletedStarterRules(originState) {
  const deleted = new Set(sanitizeStringArray(originState.deletedStarterRuleIds, 200, 120));
  originState.deletedStarterRuleIds = [...deleted];
  originState.rules = originState.rules.filter((rule) => rule.source !== 'starter' || !deleted.has(rule.id));
}

function findDuplicateRule(rules, candidate) {
  return rules.find((rule) => {
    if (rule.source === 'starter') return false;
    if (rule.actionKey !== candidate.actionKey) return false;
    if (rule.match?.autoEvidence || candidate.match.autoEvidence) {
      return NoWayAuto.key(rule.match?.autoEvidence) === NoWayAuto.key(candidate.match.autoEvidence);
    }
    if (normalizeText(rule.match?.label || rule.label) !== normalizeText(candidate.match.label)) return false;
    return true;
  });
}

function normalizeCandidate(candidate) {
  if (!candidate || typeof candidate !== 'object') return null;

  const actionKey = cleanString(candidate.actionKey || 'interaction', 60);
  const label = cleanString(candidate.label || 'Interaction', 120);
  const match = sanitizeMatch(candidate.match || {});
  match.actionKey = actionKey;
  match.label = label;
  match.labelNorm = normalizeText(match.labelNorm || label);

  if (!match.selectors.length && !match.labelNorm) return null;

  return {
    actionKey,
    label,
    match,
    confidence: clamp(Number(candidate.confidence || 0.55), 0.1, 0.99),
  };
}

function validAutoMatch(value) {
  return value && Object.keys(value).filter((name) => name !== 'navigation').sort().join(',') === 'attributes,context,eventKind,inputType,label,role,tag'
    && NoWayAuto.validateEvidence({ ...value, language: 'en' });
}

const BROAD_SELECTORS = new Set(['*', 'html', 'body', 'div', 'span', 'section', 'article', 'main', 'header', 'footer', 'nav', 'form']);

function sanitizeSelectors(value) {
  return sanitizeStringArray(value, 20, 240).filter((selector) => !BROAD_SELECTORS.has(selector.toLowerCase()));
}

function sanitizeMatch(match = {}) {
  if (match.autoEvidence && !validAutoMatch(match.autoEvidence)) throw new Error('Invalid automatic rule evidence.');
  return {
    selectors: sanitizeSelectors(match.selectors),
    textLabels: sanitizeStringArray(match.textLabels, 30, 120).map(normalizeText),
    actionKey: cleanString(match.actionKey || '', 60),
    label: cleanString(match.label || '', 120),
    labelNorm: normalizeText(match.labelNorm || match.label || ''),
    role: cleanString(match.role || '', 60),
    tag: cleanString(match.tag || '', 30),
    inputType: cleanString(match.inputType || '', 40),
    testId: cleanString(match.testId || '', 120),
    stableId: cleanString(match.stableId || '', 120),
    formLabel: cleanString(match.formLabel || '', 120),
    ...(validAutoMatch(match.autoEvidence) ? { autoEvidence: NoWayAuto.evidenceMatch(match.autoEvidence) } : {}),
  };
}

function normalizeImportPayload(payload) {
  if (!payload || payload.schemaVersion !== SCHEMA_VERSION || !payload.origins || typeof payload.origins !== 'object' || Array.isArray(payload.origins)) {
    throw new Error('Unsupported or invalid No Way! rules file.');
  }

  const origins = {};
  for (const [origin, rawState] of Object.entries(payload.origins)) {
    assertOrigin(origin);
    if (!rawState || typeof rawState !== 'object' || Array.isArray(rawState)) {
      throw new Error(`Invalid site rules entry for ${origin}.`);
    }
    const rules = Array.isArray(rawState.rules) ? rawState.rules : [];
    origins[origin] = {
      trainingEnabled: Boolean(rawState.trainingEnabled),
      protectionEnabled: Boolean(rawState.protectionEnabled),
      protectionAllowOnce: Boolean(rawState.protectionAllowOnce),
      deletedStarterRuleIds: sanitizeStringArray(rawState.deletedStarterRuleIds, 200, 120),
      rules: rules.map((rule) => normalizeImportedRule(rule)).filter(Boolean),
    };
  }

  return { schemaVersion: SCHEMA_VERSION, origins };
}

function normalizeImportedRule(rule) {
  if (!rule || typeof rule !== 'object') return null;
  const id = cleanString(rule.id || createRuleId(), 120);
  const label = cleanString(rule.label || 'Imported rule', 120);
  const actionKey = cleanString(rule.actionKey || 'interaction', 60);
  const match = sanitizeMatch(rule.match || {});
  if (!match.selectors.length && !match.labelNorm && !match.textLabels.length && !match.autoEvidence) return null;

  const source = rule.source === 'starter' ? 'starter' : 'learned';
  let kind = rule.kind === 'allow' ? 'allow' : (rule.kind === 'block' ? 'block' : null);
  let enabled = rule.enabled !== false;
  if (source === 'starter' && kind === 'allow') {
    throw new Error('Starter rules can only be Block.');
  }
  if (!kind) {
    if (source !== 'starter' && rule.enabled === false) {
      kind = 'allow';
      enabled = true;
    } else {
      kind = 'block';
    }
  }
  return {
    id,
    source,
    kind,
    enabled,
    actionKey,
    label,
    match,
    confidence: clamp(Number(rule.confidence || 0.5), 0.1, 0.99),
    createdAt: cleanString(rule.createdAt || nowIso(), 40),
    updatedAt: cleanString(rule.updatedAt || nowIso(), 40),
    hitCount: Math.max(0, Number.parseInt(rule.hitCount || 0, 10) || 0),
  };
}

async function ensureStore() {
  const store = await getStore();
  await setStore(store);
  return store;
}

async function getStore() {
  const data = await chrome.storage.local.get(STORE_KEY);
  const store = data[STORE_KEY];
  if (!store || store.schemaVersion !== SCHEMA_VERSION || typeof store.origins !== 'object') {
    return { schemaVersion: SCHEMA_VERSION, origins: {} };
  }
  stripLegacyRuleMetadata(store);
  return store;
}

async function setStore(store) {
  stripLegacyRuleMetadata(store);
  store.schemaVersion = SCHEMA_VERSION;
  store.updatedAt = nowIso();
  await chrome.storage.local.set({ [STORE_KEY]: store });
}

function stripLegacyRuleMetadata(store) {
  if (!store?.origins || typeof store.origins !== 'object') return;
  for (const originState of Object.values(store.origins)) {
    const rules = Array.isArray(originState?.rules) ? originState.rules : [];
    for (const rule of rules) {
      if (rule && typeof rule === 'object' && 'classifier' in rule) {
        delete rule.classifier;
      }
    }
  }
}

async function hasHostPermission(origin) {
  return chrome.permissions.contains({ origins: [matchPatternFromOrigin(origin)] });
}

function parsePageUrl(urlText) {
  try {
    const url = new URL(urlText || '');
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return { origin: url.origin, hostname: url.hostname };
  } catch (_) {
    return null;
  }
}

function assertOrigin(origin) {
  const page = parsePageUrl(origin);
  if (!page || page.origin !== origin) throw new Error(`Unsupported origin: ${origin}`);
}

function matchPatternFromOrigin(origin) {
  assertOrigin(origin);
  return `${origin}/*`;
}

function contentScriptIds(origin) {
  const key = stableHash(origin);
  return {
    main: `${SCRIPT_PREFIX}-main-${key}`,
    controller: `${SCRIPT_PREFIX}-controller-${key}`,
  };
}

function stableHash(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash) + text.charCodeAt(i);
    hash >>>= 0;
  }
  return hash.toString(36);
}

function createRuleId() {
  return `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function cleanString(value, maxLength) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function sanitizeStringArray(value, maxItems, maxLength) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const output = [];
  for (const item of value) {
    const text = cleanString(item, maxLength);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    output.push(text);
    if (output.length >= maxItems) break;
  }
  return output;
}

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function clamp(value, min, max) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
