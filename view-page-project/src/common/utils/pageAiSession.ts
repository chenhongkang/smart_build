import axios from "@/common/utils/axios";
import WebSocketClient, { WebSocketSendData } from "@/common/utils/webSocket";

interface ApiResponse<T> {
    result: T;
    hasError?: boolean;
}

interface PageSessionResponse {
    pageSessionId: string;
    pcTicket: string;
    pcTicketExpiresIn: number;
    mobileGrant: string;
    mobileGrantExpiresIn: number;
}

interface GrantResponse {
    mobileGrant: string;
    expiresIn: number;
}

interface TicketResponse {
    ticket: string;
    expiresIn: number;
}

interface PageAiSessionRecoveryRecord {
    pageSessionId: string;
    pageId: string;
    projectId: string;
}

const PAGE_AI_SESSION_RECOVERY_KEY = "page-ai-session-recovery";

export interface PageAiSessionClientOptions {
    pageId: string;
    projectId: string;
    onAuthenticated?: (client: PageAiSessionClient) => void;
    onGrantChanged?: (mobileGrant: string) => void;
    onMessage?: (data: any, event: MessageEvent) => void;
    onClose?: (event: CloseEvent) => void;
    onError?: (error: unknown) => void;
}

function unwrapResult<T>(response: ApiResponse<T> | null, errorMessage: string): T {
    if (!response || response.hasError || !response.result) {
        throw new Error(errorMessage);
    }
    return response.result;
}

function getServiceSuffixPath() {
    const serviceUrl = (window as any).webSetting?.serviceUrl || "";
    const suffixPathRaw = serviceUrl.replace(/^https?:\/\/[^/]+/i, "").replace(/\/$/, "");
    return suffixPathRaw ? (suffixPathRaw.startsWith("/") ? suffixPathRaw : `/${suffixPathRaw}`) : "";
}

function getPageAiWebSocketUrl(pageSessionId: string) {
    const baseUrl = (window as any).webSetting?.aiWsUrl || window.location.origin.replace(/^http/i, "ws");
    return `${baseUrl}${getServiceSuffixPath()}/ws-page-ai?pageSessionId=${encodeURIComponent(pageSessionId)}&deviceType=pc`;
}

export function getPageOnlineWebSocketUrl(pageId: string) {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    return `${protocol}://${window.location.host}${getServiceSuffixPath()}/ws-page-online?pageId=${encodeURIComponent(pageId)}`;
}

export async function issuePageOnlineTicket(pageId: string) {
    const response = (await axios.post("/unity/websocket/page-online/ticket", { pageId })) as ApiResponse<TicketResponse> | null;
    return unwrapResult(response, "获取在线用户连接凭据失败").ticket;
}

export function buildMobileGrantUrl(pageSessionId: string, mobileGrant: string) {
    const url = new URL((window as any).webSetting.mobileAiUrl, window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("pageSessionId", pageSessionId);
    url.searchParams.set("mobileGrant", mobileGrant);
    return url.toString();
}

function getPageAiSessionRecoveryRecord(): PageAiSessionRecoveryRecord | null {
    try {
        const value = window.sessionStorage.getItem(PAGE_AI_SESSION_RECOVERY_KEY);
        if (!value) return null;
        const record = JSON.parse(value) as PageAiSessionRecoveryRecord;
        if (!record.pageSessionId || !record.pageId || !record.projectId) {
            window.sessionStorage.removeItem(PAGE_AI_SESSION_RECOVERY_KEY);
            return null;
        }
        return record;
    } catch {
        window.sessionStorage.removeItem(PAGE_AI_SESSION_RECOVERY_KEY);
        return null;
    }
}

function savePageAiSessionRecoveryRecord(record: PageAiSessionRecoveryRecord) {
    window.sessionStorage.setItem(PAGE_AI_SESSION_RECOVERY_KEY, JSON.stringify(record));
}

function clearPageAiSessionRecoveryRecord(pageSessionId?: string) {
    const record = getPageAiSessionRecoveryRecord();
    if (!pageSessionId || record?.pageSessionId === pageSessionId) {
        window.sessionStorage.removeItem(PAGE_AI_SESSION_RECOVERY_KEY);
    }
}

export function hasRestorablePageAiSession(pageId: string, projectId: string) {
    const record = getPageAiSessionRecoveryRecord();
    return record?.pageId === pageId && record?.projectId === projectId;
}

export class PageAiSessionClient {
    private options: PageAiSessionClientOptions;
    private socket: WebSocketClient | null = null;
    private initialPcTicket = "";
    private currentMobileGrant = "";
    private grantRefreshTimer: number | null = null;
    private refreshGrantPromise: Promise<void> | null = null;
    private startPromise: Promise<void> | null = null;
    private closed = false;
    pageSessionId = "";

    constructor(options: PageAiSessionClientOptions) {
        this.options = options;
    }

    start() {
        if (!this.startPromise) {
            this.startPromise = this.startInternal();
        }
        return this.startPromise;
    }

    send(data: WebSocketSendData) {
        this.socket?.send(data);
    }

    isAuthenticated() {
        return !!this.socket?.isAuthenticated();
    }

    updatePage(pageId: string, projectId: string) {
        if (!pageId || !projectId || projectId !== this.options.projectId) return false;
        this.options.pageId = pageId;
        if (this.pageSessionId) {
            savePageAiSessionRecoveryRecord({
                pageSessionId: this.pageSessionId,
                pageId,
                projectId
            });
        }
        return true;
    }

    async close() {
        this.closed = true;
        this.clearGrantRefreshTimer();
        this.socket?.destroy();
        this.socket = null;
        const pageSessionId = this.pageSessionId;
        clearPageAiSessionRecoveryRecord(pageSessionId);
        this.pageSessionId = "";
        this.initialPcTicket = "";
        this.currentMobileGrant = "";
        if (pageSessionId) {
            try {
                await axios.post(`/unity/mobile/page-session/${encodeURIComponent(pageSessionId)}/close`);
            } catch (error) {
                console.warn("关闭移动控制会话失败", error);
            }
        }
    }

    suspend() {
        this.closed = true;
        this.clearGrantRefreshTimer();
        this.socket?.destroy();
        this.socket = null;
    }

    private async startInternal() {
        this.closed = false;
        const recoveryRecord = getPageAiSessionRecoveryRecord();
        const canRestore = recoveryRecord?.pageId === this.options.pageId && recoveryRecord?.projectId === this.options.projectId;
        if (recoveryRecord && !canRestore) {
            clearPageAiSessionRecoveryRecord();
        }

        if (canRestore && recoveryRecord) {
            this.pageSessionId = recoveryRecord.pageSessionId;
        } else {
            const response = (await axios.post("/unity/mobile/page-session", {
                pageId: this.options.pageId,
                projectId: this.options.projectId
            })) as ApiResponse<PageSessionResponse> | null;
            const session = unwrapResult(response, "创建移动控制会话失败");

            if (this.closed) {
                try {
                    await axios.post(`/unity/mobile/page-session/${encodeURIComponent(session.pageSessionId)}/close`);
                } catch (error) {
                    console.warn("清理已取消的移动控制会话失败", error);
                }
                return;
            }

            this.pageSessionId = session.pageSessionId;
            this.initialPcTicket = session.pcTicket;
            this.currentMobileGrant = session.mobileGrant;
            this.scheduleGrantRefresh(session.mobileGrantExpiresIn);
            savePageAiSessionRecoveryRecord({
                pageSessionId: session.pageSessionId,
                pageId: this.options.pageId,
                projectId: this.options.projectId
            });
        }

        this.socket = new WebSocketClient({
            url: () => getPageAiWebSocketUrl(this.pageSessionId),
            autoConnect: false,
            reconnect: true,
            reconnectInterval: 3000,
            maxReconnectCount: 3,
            heartbeatInterval: 5000,
            heartbeatMessage: () =>
                JSON.stringify({
                    pageSessionId: this.pageSessionId,
                    deviceType: "pc",
                    type: "heartbeat"
                }),
            authentication: {
                ticketProvider: () => this.takePcTicket()
            },
            onAuthenticated: () => {
                if (canRestore) {
                    void this.refreshGrant();
                }
                this.options.onAuthenticated?.(this);
                this.options.onGrantChanged?.(this.currentMobileGrant);
            },
            onMessage: (data, event) => {
                if (data?.type === "mobile_connected") {
                    void this.refreshGrant();
                }
                this.options.onMessage?.(data, event);
            },
            onClose: event => this.options.onClose?.(event),
            onConnectError: error => this.options.onError?.(error),
            onReconnectError: error => this.options.onError?.(error),
            shouldReconnect: () => !this.closed
        });
        try {
            await this.socket.connect();
        } catch (error) {
            if (canRestore) {
                clearPageAiSessionRecoveryRecord(this.pageSessionId);
            }
            throw error;
        }
    }

    private async takePcTicket() {
        if (this.initialPcTicket) {
            const ticket = this.initialPcTicket;
            this.initialPcTicket = "";
            return ticket;
        }
        const response = (await axios.post(`/unity/mobile/page-session/${encodeURIComponent(this.pageSessionId)}/pc-ticket`)) as ApiResponse<TicketResponse> | null;
        return unwrapResult(response, "获取移动控制连接凭据失败").ticket;
    }

    private refreshGrant() {
        if (!this.refreshGrantPromise) {
            this.refreshGrantPromise = this.refreshGrantInternal().finally(() => {
                this.refreshGrantPromise = null;
            });
        }
        return this.refreshGrantPromise;
    }

    private async refreshGrantInternal() {
        if (this.closed || !this.pageSessionId) return;
        try {
            const response = (await axios.post(`/unity/mobile/page-session/${encodeURIComponent(this.pageSessionId)}/grant`)) as ApiResponse<GrantResponse> | null;
            const grant = unwrapResult(response, "刷新二维码凭据失败");
            this.currentMobileGrant = grant.mobileGrant;
            this.scheduleGrantRefresh(grant.expiresIn);
            if (this.socket?.isAuthenticated()) {
                this.options.onGrantChanged?.(grant.mobileGrant);
            }
        } catch (error) {
            this.currentMobileGrant = "";
            this.clearGrantRefreshTimer();
            this.options.onGrantChanged?.("");
            this.options.onError?.(error);
        }
    }

    private scheduleGrantRefresh(expiresIn: number) {
        this.clearGrantRefreshTimer();
        const refreshDelay = Math.max((expiresIn - 30) * 1000, 1000);
        this.grantRefreshTimer = window.setTimeout(() => {
            this.grantRefreshTimer = null;
            void this.refreshGrant();
        }, refreshDelay);
    }

    private clearGrantRefreshTimer() {
        if (this.grantRefreshTimer !== null) {
            window.clearTimeout(this.grantRefreshTimer);
            this.grantRefreshTimer = null;
        }
    }
}

export default PageAiSessionClient;
