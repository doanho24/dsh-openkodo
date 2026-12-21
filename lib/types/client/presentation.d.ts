/** English and Chinese copy, shared formatters and the native Host-token theme. */
import { type CSSProperties } from 'react';
import type { KodoAccountSwitch, KodoUsage } from '../contracts.ts';
/** Copy dictionaries for the OpenKodo settings page. English is the key-set source of truth. */
export declare const en: {
    accountsTitle: string;
    accountsRefresh: string;
    accountsBlocked: string;
    accountsEmpty: string;
    accountsMax: string;
    accountsWriteFailed: string;
    accountsReadFailed: string;
    accountsCleanupFailed: string;
    accountsRemoveKeyFailed: string;
    accountsStatusUnknown: string;
    accountDefault: string;
    accountDefaultTag: string;
    accountAdd: string;
    accountRename: string;
    accountReplaceKey: string;
    accountConfigureKey: string;
    accountRemove: string;
    accountSetPrimary: string;
    accountKeyShow: string;
    accountKeyHide: string;
    accountRemoveHint: string;
    accountName: string;
    accountKeyHint: string;
    accountKeyInvalid: string;
    accountConfirm: string;
    accountCancel: string;
    accountAutoSwitch: string;
    accountAutoSwitchHint: string;
    accountPreferredTag: string;
    accountSwitchAction: string;
    accountSwitchTitle: string;
    accountSwitchBack: string;
    accountSwitchHint: string;
    accountSwitchFailed: string;
    sidebarChooseAccount: string;
    sidebarSearchAccounts: string;
    sidebarNoMatchingAccounts: string;
    sidebarReturnToMain: string;
    accountSessionMain: string;
    accountFallbackQuota: string;
    accountFallbackRateLimit: string;
    accountFallbackCredential: string;
    switchNotice_quota: string;
    'switchNotice_rate-limit': string;
    switchNotice_credential: string;
    lastRequestLabel: string;
    relativeNow: string;
    relativeSeconds: string;
    relativeMinutes: string;
    relativeHours: string;
    relativeDays: string;
    quotaIconLabel: string;
    accountsSummary: string;
    accountsSummaryEmpty: string;
    accountsAvailability: string;
    accountsAvailabilityFailed: string;
    accountsDetails: string;
    accountsDetailsHide: string;
    accountRankBackup: string;
    accountManagePrimary: string;
    accountManageBackup: string;
    accountDragHandle: string;
    accountConfigureHint: string;
    usageTitle: string;
    usageRollingCompact: string;
    usageRollingShort: string;
    usageWeekShort: string;
    usageMonthShort: string;
    usage_rolling: string;
    usage_weekly: string;
    usage_monthly: string;
    usageFreesLabel: string;
    usageResetsLabel: string;
    usageFreeMinutes: string;
    usageFreeHours: string;
    usageFreeDays: string;
    usageFreeDue: string;
    usageFreeUnknown: string;
    usageFreeCompactMinutes: string;
    usageFreeCompactHours: string;
    usageFreeCompactDays: string;
    usageFreeCompactDue: string;
    usageFreeCompactUnknown: string;
    usageNothingSpent: string;
    usageCredits: string;
    usageRemaining: string;
    usageBalanceLabel: string;
    usageNoMonthlyPool: string;
    usageMissingCredential: string;
    usageErrorAuth: string;
    usageErrorQuota: string;
    usageErrorRateLimit: string;
    usageErrorUnknown: string;
    usageAddKey: string;
    usageAddKeyHint: string;
    usageRequests: string;
    usageRequestsModel: string;
    usageRequestsCount: string;
    usagePlanLabel: string;
    usageLimited: string;
    usageLoading: string;
    usageUnavailable: string;
    usageStaleShort: string;
    usageFallbackShort: string;
    usageStaleHint: string;
    usageRefreshFailed: string;
    usageLastUpdated: string;
    usageRetry: string;
    usageRefresh: string;
    sessionUsageTitle: string;
    sessionUsageRequests: string;
    sessionUsageInput: string;
    sessionUsageOutput: string;
    sessionUsageCacheHit: string;
    sessionUsageCost: string;
    sessionUsageHint: string;
    sidebarQuotaCollapse: string;
    usageRefreshing: string;
    nav: string;
    titleLabel: string;
    starProject: string;
    starProjectTitle: string;
    enabledLabel: string;
    enabledHint: string;
    enabledOff: string;
    enabledFailed: string;
    keyLabel: string;
    keyConfigured: string;
    keyMissing: string;
    modelsLabel: string;
    modelsSourceLabel: string;
    modelsRefresh: string;
    modelsBatchMenu: string;
    modelsBatchMenuLabel: string;
    modelsEnableAll: string;
    modelsDisableAll: string;
    modelsLoading: string;
    modelsFailed: string;
    modelsStale: string;
    modelsSourceFailed: string;
    modelsSourceCurrent: string;
    modelsSourceNeverFetched: string;
    modelsSourceUpdated: string;
    modelsRefreshing: string;
    modelsRefreshingShort: string;
    modelsEmpty: string;
    modelsBatchEnabled: string;
    modelsBatchDisabled: string;
    modelsBatchUndo: string;
    modelsBatchDismiss: string;
    limitsFilterLabel: string;
    limitsFilterPlaceholder: string;
    limitsSummary: string;
    limitsContext: string;
    limitsOutput: string;
    defaultReasoningEffort: string;
    defaultReasoningInherit: string;
    defaultReasoningHint: string;
    defaultReasoningUnavailable: string;
    defaultReasoningReset: string;
    thinkingBudgets: string;
    thinkingBudgetsHint: string;
    thinkingBudgetAddLabel: string;
    thinkingBudgetAdd: string;
    thinkingBudgetRemove: string;
    thinkingBudgetQuickLabel: string;
    capacityDefault: string;
    capacityDefaultCapped: string;
    capacityMissing: string;
    capacitySaved: string;
    modalityLabel: string;
    modalityText: string;
    modalityImage: string;
    modalityAudio: string;
    modalityVideo: string;
    modalityPdf: string;
    modalityUnknown: string;
    modalityUpstreamHint: string;
    priceLabel: string;
    priceInput: string;
    priceOutput: string;
    priceCacheRead: string;
    priceCacheWrite: string;
    priceTier: string;
    priceMultiplier: string;
    priceUnpublished: string;
    priceFree: string;
    protocolLabel: string;
    familyLabel: string;
    capabilitiesLabel: string;
    capabilitiesNone: string;
    kodoPlanLabel: string;
    kodoPlanHint: string;
    kodoPlan_go: string;
    kodoPlan_lite: string;
    kodoPlan_pro: string;
    kodoPlan_max: string;
    quotaEstimateLabel: string;
    quotaPlanCap: string;
    quotaRequestCount: string;
    quotaPeakFactorNote: string;
    quotaBasisNote: string;
    quotaBasisNote_chat: string;
    quotaBasisNote_agent: string;
    quotaProfileLabel: string;
    quotaProfile_chat: string;
    quotaProfile_coding: string;
    quotaProfile_agent: string;
    quotaPlanPreviewLabel: string;
    quotaPillRemainingCalls: string;
    quotaPillModelLimited: string;
    quotaBottleneck_rolling: string;
    quotaBottleneck_weekly: string;
    quotaBottleneck_monthly: string;
    quotaBottleneck_requests: string;
    quotaGuardrailLabel: string;
    quotaGuardrailNote: string;
    modelBadgeBasis: string;
    modelBadgeCap: string;
    modelBadgeTitle: string;
    modelBadgeAria: string;
    modelMultiplierAria: string;
    modelFreeAria: string;
    failureRetryable: string;
    failurePermanent: string;
    failureRetryAt: string;
    failureAccountScoped: string;
    failureModelScoped: string;
    failureProviderUnavailable: string;
    visibilityHint: string;
    modelVisibleLabel: string;
    configurationMissing: string;
    configurationMissingHint: string;
    pickerFailed: string;
    deprecatedBadge: string;
    deprecatedHint: string;
    newHint: string;
    newBadge: string;
    releaseSource: string;
    modelDetails: string;
    filterLabel: string;
    filterAll: string;
    filterEnabled: string;
    filterDisabled: string;
    filterNew: string;
    filterCustom: string;
    filterDeprecated: string;
    modelsFilterSortBtn: string;
    modelsFilterSortLabel: string;
    modelsMoreFiltersHeading: string;
    modelsResetFilterSort: string;
    modelSortLabel: string;
    modelSortDefault: string;
    modelSortRequests: string;
    modelSortContext: string;
    modelSortRelease: string;
    modelSortShort_requests: string;
    modelSortShort_context: string;
    modelSortShort_release: string;
    limitsResetModel: string;
    limitsResetAll: string;
    limitsNoMatches: string;
    limitsContextLabel: string;
    limitsOutputLabel: string;
    advancedResetAll: string;
    sidebarEntryLabel: string;
    sidebarEntrySummary: string;
    sidebarEntryFailed: string;
    immediateWriteFailed: string;
    advancedSaveHint: string;
    settingsTabsLabel: string;
    settingsTabOverview: string;
    settingsTabModels: string;
    settingsTabAppearance: string;
    settingsTabAdvanced: string;
    usageAppearanceReset: string;
    appearanceGroupComposer: string;
    appearanceGroupWorkspace: string;
    appearanceSandboxTitle: string;
    appearanceSandboxNormal: string;
    appearanceSandboxAlert: string;
    appearanceSandboxAccount: string;
    usageDisplayOffNote: string;
    usagePillLegendConcentric: string;
    usagePillLegendRings: string;
    showSidebarQuotaLabel: string;
    showSidebarQuotaSummary: string;
    showSidebarQuotaHint: string;
    showModelBadgeLabel: string;
    showModelBadgeSummary: string;
    showModelBadgeHint: string;
    usagePillStyleLabel: string;
    usagePillStylePreviewHint: string;
    usagePillStyle_badge: string;
    usagePillStyle_concentric: string;
    usagePillStyle_fill: string;
    usagePillStyle_bars: string;
    usagePillStyle_rings: string;
    usagePillBorderLabel: string;
    usagePillBorderSummary: string;
    groupConnection: string;
    groupCacheTimeouts: string;
    groupRetryPolicy: string;
    groupImages: string;
    usageDisplayLabel: string;
    usageDisplaySummary: string;
    usageDisplayHint: string;
    usageDisplay_auto: string;
    usageDisplay_always: string;
    usageDisplay_off: string;
    baseURLLabel: string;
    baseURLHint: string;
    proxyURLLabel: string;
    proxyURLHint: string;
    proxyURLInvalid: string;
    refreshMinutesLabel: string;
    refreshMinutesHint: string;
    streamIdleTimeoutMsLabel: string;
    streamIdleTimeoutMsHint: string;
    requestPreparationTimeoutMsLabel: string;
    requestPreparationTimeoutMsHint: string;
    requestTimeoutMsLabel: string;
    requestTimeoutMsHint: string;
    retryModeLabel: string;
    retryModeHint: string;
    retryMode_normal: string;
    retryMode_always: string;
    retryMaxRetriesLabel: string;
    retryMaxRetriesHint: string;
    retryMaxDelayMsLabel: string;
    retryMaxDelayMsHint: string;
    maxImagesLabel: string;
    maxImagesHint: string;
    maxRequestImageBytesLabel: string;
    maxRequestImageBytesHint: string;
    requestImagePixelBudgetLabel: string;
    requestImagePixelBudgetHint: string;
    requestImageMaxBytesLabel: string;
    requestImageMaxBytesHint: string;
    overridden: string;
    tabIssue: string;
    tabUnsaved: string;
    reset: string;
    invalidValue: string;
    invalidUrlDetail: string;
    invalidIntRangeDetail: string;
    invalidIntMinDetail: string;
    invalidNumberRangeDetail: string;
    invalidRetryMaxDelayDetail: string;
    advancedDefaultValue: string;
    advancedDefaultEmpty: string;
    advancedResetField: string;
    advancedUnitApprox: string;
    advancedUnitSeconds: string;
    advancedUnitMinutes: string;
    advancedUnitHours: string;
    advancedUnitDays: string;
    probeConnection: string;
    probeTesting: string;
    probeHint: string;
    probeModelsLabel: string;
    probeUsageLabel: string;
    probeOk: string;
    probeUsageOk: string;
    probeFailed: string;
    save: string;
    discard: string;
    saving: string;
    savedFailed: string;
    readOnly: string;
    settingsLoading: string;
    unavailable: string;
    navLabel: string;
    pageStatusOn: string;
    pageStatusOff: string;
    pageTitle: string;
    pageSubtitle: string;
    pageTabsLabel: string;
    tabOverview: string;
    tabAccounts: string;
    tabModels: string;
    tabPlan: string;
    planTitle: string;
    planSubtitle: string;
    planTierGroup: string;
    planReset: string;
    planAllocated: string;
    planLeft: string;
    planBudget: string;
    planPinnedTag: string;
    planUnlistedTag: string;
    planRequests: string;
    planSliderLabel: string;
    planTotalLabel: string;
    planTotalValue: string;
    planWindowNote: string;
    planBasisNote: string;
    planAttributionNote: string;
    planNoSpendNote: string;
    planUnattributed: string;
    planPreviewNote: string;
    planEmpty: string;
    planNotIncluded: string;
    planFreeTag: string;
    planBudgetFree: string;
    planBudgetPool: string;
    planCapNote: string;
    planUncappedNote: string;
    tabAppearance: string;
    tabAdvanced: string;
    tabAbout: string;
    pageLoading: string;
    pageUnavailable: string;
    pageCrashTitle: string;
    pageCrashHint: string;
    pageRetry: string;
    openFullPage: string;
    overviewCurrentAccount: string;
    overviewSummaryPlan: string;
    overviewSummaryBalance: string;
    overviewSummaryRequests: string;
    overviewSummaryCurrentPeriod: string;
    overviewSummaryTokens: string;
    overviewSummarySubscription: string;
    overviewSwitchAccount: string;
    overviewManageAccounts: string;
    overviewProviderStatus: string;
    overviewWorkspaceTitle: string;
    overviewWorkspaceModels: string;
    overviewWorkspaceModelsCount: string;
    overviewOpenModels: string;
    overviewOpenAppearance: string;
    overviewOnboardTitle: string;
    overviewOnboardSub: string;
    overviewOnboardStep1: string;
    overviewOnboardStep2: string;
    overviewOnboardStep3: string;
    overviewOnboardCta: string;
    overviewFallbackOrder: string;
    overviewLoading: string;
    overviewQuotaTitle: string;
    overviewRequestsTitle: string;
    overviewPlanLabel: string;
    accountsPageHint: string;
    modelsPageHint: string;
    aboutTitle: string;
    aboutVersion: string;
    aboutPackage: string;
    aboutHost: string;
    aboutEntry: string;
    aboutBuild: string;
    aboutDiagnostics: string;
    aboutCopyDiagnostics: string;
    aboutCopiedDiagnostics: string;
    aboutCopyFailed: string;
    aboutExportHint: string;
    aboutRepo: string;
    aboutDocs: string;
    aboutChangelog: string;
    aboutOk: string;
    aboutOff: string;
    aboutNa: string;
    aboutLastRefresh: string;
    aboutEntryValue: string;
    modelUnavailableBadge: string;
    modelUnavailableHint: string;
    priceFreeUntil: string;
    priceRegularRates: string;
    pricePeakRates: string;
    pricePeakHours: string;
    priceDiscountBadge: string;
    priceDiscountHint: string;
    priceListBefore: string;
    modelBadgeFreeUntil: string;
    modelFreeUntilAria: string;
    modelBadgeDiscount: string;
    modelMultiplierPeakActiveNote: string;
    modelMultiplierPeakScheduleNote: string;
    modelPeakChip: string;
};
/** Chinese copy; the key set mirrors {@link en}. */
export declare const zh: typeof en;
/** JA copy; the key set mirrors {@link en}. */
export declare const ja: typeof en;
/** DE copy; the key set mirrors {@link en}. */
export declare const de: typeof en;
/** FR copy; the key set mirrors {@link en}. */
export declare const fr: typeof en;
/** ES copy; the key set mirrors {@link en}. */
export declare const es: typeof en;
/** Every copy key this page's dictionaries must supply. */
export type OpenKodoKey = keyof typeof en;
/** All visual values shared by the settings and quota surfaces. */
export interface KodoThemeTokens {
    readonly bg: string;
    readonly surface: string;
    readonly surface2: string;
    readonly border: string;
    /** Control boundary; a checked local value so WCAG 1.4.11 3:1 never depends on Host tokens. */
    readonly borderStrong: string;
    readonly text: string;
    readonly muted: string;
    readonly accent: string;
    readonly accentSoft: string;
    readonly onAccent: string;
    /** A complete box-shadow declaration, not merely a shadow color. */
    readonly shadow: string;
    readonly success: string;
    readonly warning: string;
    readonly danger: string;
    readonly font: string;
    readonly displayFont: string;
    readonly numberFont: string;
    readonly radiusSmall: string;
    readonly radiusControl: string;
    readonly radiusPill: string;
    readonly radiusOption: string;
    readonly radiusCard: string;
    readonly radiusPopover: string;
    readonly radiusModal: string;
    readonly focusWidth: string;
    readonly displayWeight: string;
    readonly displayTracking: string;
}
/** Host color scheme the native theme follows. */
export type KodoThemeScheme = 'dark' | 'light';
/**
 * Share of the theme's text colour mixed into a quota bar's track. Host light
 * can paint the layer a card sits on with the card's own colour, so a track
 * made of that surface token disappears against it; mixing text into the
 * backdrop keeps the bar legible on every Host surface the pale layer cannot
 * guarantee. Exported so the contrast tests composite exactly the percentage
 * the stylesheet paints.
 */
export declare const QUOTA_TRACK_PERCENT = 18;
/**
 * Neutral values used when Native cannot resolve a Host token, and the resolved
 * value of every contrast-checked token: those must keep WCAG 1.4.11 3:1
 * whatever palette Host or a third-party theme supplies.
 */
export declare const KODO_THEME_FALLBACKS: Record<KodoThemeScheme, KodoThemeTokens>;
/** The single native theme, per Host color scheme. */
export declare const KODO_THEME_TOKENS: Record<KodoThemeScheme, KodoThemeTokens>;
/** Follow the Host's body color-scheme marker via one shared MutationObserver. */
export declare function useHostScheme(): KodoThemeScheme;
/** Resolve the native theme in the Host's current color scheme. */
export declare function useKodoThemeTokens(): KodoThemeTokens;
/** A published rate in USD per million tokens, with only the digits the rate needs. */
export declare function formatTokenPrice(rate: number, locale?: string): string;
/**
 * A published `free_until` instant as a calendar date. The catalog states the
 * cutoff in UTC, so the date is formatted in UTC too rather than shifting a
 * midnight cutoff into the previous day in western timezones.
 * @param iso - ISO-8601 instant published by the catalog.
 * @param locale - active UI locale, when known.
 * @returns the calendar date, or the raw value when it cannot be parsed.
 */
export declare function formatFreeUntil(iso: string, locale?: string): string;
/** Copy lookup used by the shared presentation helpers. */
export type CopyTranslate = (key: keyof typeof en, params?: Record<string, unknown>) => string;
/** A credit amount in US dollars, rounded to cents. */
export declare function formatCredits(amount: number, locale?: string): string;
/** Group a token count, as used by context-tier thresholds. */
export declare function formatTokenCount(value: number, locale?: string): string;
/** A short token count for compact cards; the exact figure belongs in its title. */
export declare function formatCompactTokens(value: number, locale?: string): string;
/** True when a window already refuses requests. */
export declare function isWindowLimited(window: {
    status?: string;
    percent: number;
}): boolean;
/**
 * The one-decimal reading of one window.
 *
 * Percentages arrive with two decimals; one decimal keeps a fine-grained window
 * readable without overflowing the fixed columns. A whole value renders without
 * the fraction (`46.92` → `46.9`, `25` → `25`) because a JS number drops a
 * trailing zero. 100% keeps meaning "this window refuses requests" rather than
 * "rounded up to the cap", so a nearly spent window reads 99.9%.
 */
export declare function displayPercent(window: {
    status?: string;
    percent: number;
}): number;
/** `$used / $limit` for a window whose absolute amounts the Host reported. */
export declare function spendAmount(window: {
    used?: number;
    limit?: number;
}, t: CopyTranslate, locale?: string): string | undefined;
/**
 * The monthly pool's two lines: `$used / $limit` like every other window, plus
 * what is still left. A wallet-only account has no pool at all and says so
 * instead of reading as a zero-percent pool.
 */
export declare function monthlyLines(usage: KodoUsage, t: CopyTranslate, locale?: string): {
    amount?: string;
    note?: string;
};
/** Keep a Host diagnostic to the length the surfaces can show. */
export declare function truncateDiagnostic(message: string, max?: number): string;
/**
 * The credits of one finished request. Per-request amounts are tiny, so they
 * keep enough decimals to stay readable and a non-zero value never prints as
 * "$0.00".
 * @param amount - the credits the gateway reported, in US dollars.
 * @param locale - active client locale.
 * @returns the formatted amount.
 */
export declare function formatRequestCredits(amount: number, locale?: string): string;
/**
 * A compact relative time, in the same units the quota windows use.
 * @param at - the event time in Unix milliseconds.
 * @param t - copy lookup.
 * @param now - the current time in Unix milliseconds.
 * @returns the relative time.
 */
export declare function formatRelativeTime(at: number, t: CopyTranslate, now?: number): string;
/**
 * The per-request credits line, or undefined when the gateway reported none.
 * @param usage - the account's live usage.
 * @param t - copy lookup.
 * @param locale - active client locale.
 * @param now - the current time in Unix milliseconds.
 * @returns the line, or undefined.
 */
export declare function lastRequestText(usage: KodoUsage, t: CopyTranslate, locale?: string, now?: number): string | undefined;
/**
 * One account-switch notice naming both accounts, the reason and when it
 * happened. An account without a display name falls back to its reference.
 * @param notice - the switch the Host recorded for this account.
 * @param accounts - the account set the notice refers to.
 * @param t - copy lookup.
 * @param now - the current time in Unix milliseconds.
 * @returns the notice text.
 */
export declare function failoverNoticeText(notice: KodoAccountSwitch, accounts: readonly {
    apiKeyEnv: string;
    name?: string;
}[], t: CopyTranslate, now?: number): string;
/**
 * The localized reason and next step for one refused usage read. The Host
 * message stays English and is only ever a secondary diagnostic line.
 * @param failure - the refused read's classified shape.
 * @param t - copy lookup.
 * @returns the headline to show.
 */
export declare function usageFailureCopy(failure: {
    status?: number;
    missingCredential?: boolean;
}, t: CopyTranslate): string;
/** Format a date/time stamp using a module-level cached Intl.DateTimeFormat instance. */
export declare function formatDateTime(value: number | string | Date, locale?: string, options?: Intl.DateTimeFormatOptions): string;
/** Internal derived custom properties; third-party themes customize the Host tokens instead. */
export declare function themeStyle(tokens: KodoThemeTokens): CSSProperties;
