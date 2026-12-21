import type { SnapshotStore } from '@deepseek-ai/dsh-client-store';
import type { ModelDirectoryState } from '@deepseek-ai/dsh-client-ui-model-selection/client';
import { type KodoModelCatalog, type KodoSessionUsage, type KodoUsage, type UsageWindow, type UsagePillStyle, type KodoSessionAccount } from '../contracts.ts';
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client';
import type { OpenKodoSettings } from './controller.ts';
import type { SharedModelCatalog } from './model-catalog-store.ts';
export interface UsagePillProps {
    directory: SnapshotStore<ModelDirectoryState>;
    settings: ConfigForm<OpenKodoSettings>;
    readUsage: (force?: boolean) => Promise<KodoUsage>;
    readAccountUsage?: (ref: string, force?: boolean) => Promise<KodoUsage>;
    /** Token usage of this plugin's replies in the active DSH session. */
    readSessionUsage?: (sessionId: string) => Promise<KodoSessionUsage>;
    readModels?: () => Promise<KodoModelCatalog>;
    /** Shared client-side model catalog cache; falls back to `readModels` when omitted. */
    catalog?: SharedModelCatalog;
    t: (key: string, params?: Record<string, unknown>) => string;
    getLocale?: () => string;
    credentialChanges?: SnapshotStore<number>;
    selectAccount?: (ref: string) => Promise<boolean>;
    sessionId?: string;
    sessionAccount?: KodoSessionAccount;
    /**
     * Open the account settings from a cold-start popover. Returns whether a
     * surface could be opened, so a host without one shows the guidance instead.
     */
    openSettings?: () => boolean;
}
/** A root sidebar entry receives its width mode from the host slot owner. */
export type SidebarQuotaProps = Omit<UsagePillProps, 'directory'> & {
    wide: boolean;
    activeConversation?: SnapshotStore<{
        id: string;
        account?: KodoSessionAccount;
    } | undefined>;
};
/** Render a live, non-interactive quota trigger sample for Settings and Console appearance cards. */
export declare function UsageTriggerPreview({ style, border, rollingShort, weekShort, monthShort, rolling, weekly, monthly, accountName, className, }: {
    style: UsagePillStyle;
    border: boolean;
    rollingShort: string;
    weekShort: string;
    monthShort?: string;
    rolling?: UsageWindow;
    weekly?: UsageWindow;
    monthly?: UsageWindow;
    accountName?: string;
    className?: string;
}): import("react").JSX.Element;
/** Only a visible, enabled input indicator mounts the usage poller. */
export declare function UsagePill({ directory, ...props }: UsagePillProps): import("react").JSX.Element;
export declare function SidebarQuota({ wide, activeConversation, ...props }: SidebarQuotaProps): import("react").JSX.Element;
