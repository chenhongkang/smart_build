type WebSocketPrimitiveData = string | ArrayBuffer | Blob | ArrayBufferView;

export type WebSocketSendData = WebSocketPrimitiveData | Record<string, any> | Array<any>;
export type WebSocketEventName = "open" | "message" | "error" | "close" | "reconnect";
export type WebSocketListenerMap = {
    open: Event;
    message: MessageEvent;
    error: Event;
    close: CloseEvent;
    reconnect: { count: number };
};

export interface WebSocketClientOptions {
    url: string | (() => string);
    protocols?: string | string[];
    autoConnect?: boolean;
    reconnect?: boolean;
    reconnectInterval?: number;
    maxReconnectCount?: number;
    heartbeatInterval?: number;
    heartbeatMessage?: WebSocketPrimitiveData | (() => WebSocketPrimitiveData);
    serializer?: (data: any) => WebSocketPrimitiveData;
    parser?: (event: MessageEvent) => any;
    authentication?: {
        ticketProvider: () => Promise<string>;
        createMessage?: (ticket: string) => WebSocketSendData;
        isSuccess?: (data: any) => boolean;
    };
    shouldReconnect?: (event?: CloseEvent | Event | null) => boolean;
    onOpen?: (event: Event) => void;
    onMessage?: (data: any, event: MessageEvent) => void;
    onError?: (event: Event) => void;
    onReconnectError?: (event: Event) => void;
    onClose?: (event: CloseEvent) => void;
    onReconnect?: (count: number) => void;
    onAuthenticated?: (data: any, event: MessageEvent) => void;
    onConnectError?: (error: unknown) => void;
}

type WebSocketListener<T extends WebSocketEventName> = (payload: WebSocketListenerMap[T]) => void;

const DEFAULT_RECONNECT_INTERVAL = 3000;
const DEFAULT_HEARTBEAT_INTERVAL = 30000;
const DEFAULT_HEARTBEAT_MESSAGE = "ping";

function isWebSocketBinaryData(data: any): data is WebSocketPrimitiveData {
    return typeof data === "string" || data instanceof ArrayBuffer || data instanceof Blob || ArrayBuffer.isView(data);
}

function defaultSerializer(data: any): WebSocketPrimitiveData {
    return isWebSocketBinaryData(data) ? data : JSON.stringify(data);
}

function defaultParser(event: MessageEvent) {
    if (typeof event.data !== "string") {
        return event.data;
    }

    try {
        return JSON.parse(event.data);
    } catch (error) {
        return event.data;
    }
}

export class WebSocketClient {
    private socket: WebSocket | null = null;
    private heartbeatTimer: number | null = null;
    private reconnectTimer: number | null = null;
    private reconnectCount = 0;
    private manuallyClosed = false;
    private authenticated = false;
    private connectSequence = 0;
    private listeners: {
        [K in WebSocketEventName]: Set<WebSocketListener<K>>;
    } = {
        open: new Set(),
        message: new Set(),
        error: new Set(),
        close: new Set(),
        reconnect: new Set()
    };

    readonly options: Required<Pick<WebSocketClientOptions, "autoConnect" | "reconnect" | "reconnectInterval" | "maxReconnectCount" | "heartbeatInterval" | "serializer" | "parser">> &
        Omit<WebSocketClientOptions, "autoConnect" | "reconnect" | "reconnectInterval" | "maxReconnectCount" | "heartbeatInterval" | "serializer" | "parser">;

    constructor(options: WebSocketClientOptions) {
        this.options = {
            autoConnect: true,
            reconnect: true,
            reconnectInterval: DEFAULT_RECONNECT_INTERVAL,
            maxReconnectCount: Infinity,
            heartbeatInterval: DEFAULT_HEARTBEAT_INTERVAL,
            heartbeatMessage: DEFAULT_HEARTBEAT_MESSAGE,
            serializer: defaultSerializer,
            parser: defaultParser,
            ...options
        };

        if (this.options.autoConnect) {
            void this.connect();
        }
    }

    async connect() {
        if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
            return this.socket;
        }

        this.manuallyClosed = false;
        this.authenticated = !this.options.authentication;
        this.clearReconnectTimer();
        const connectSequence = ++this.connectSequence;

        let ticket = "";
        if (this.options.authentication) {
            try {
                ticket = await this.options.authentication.ticketProvider();
            } catch (error) {
                if (connectSequence !== this.connectSequence || this.manuallyClosed) {
                    return null;
                }
                this.options.onConnectError?.(error);
                this.tryReconnect(null);
                return null;
            }
        }

        if (connectSequence !== this.connectSequence || this.manuallyClosed) {
            return null;
        }

        const url = typeof this.options.url === "function" ? this.options.url() : this.options.url;
        const socket = this.options.protocols ? new WebSocket(url, this.options.protocols) : new WebSocket(url);
        this.socket = socket;

        socket.onopen = event => {
            if (this.options.authentication) {
                const createMessage = this.options.authentication.createMessage || ((value: string) => ({ type: "authenticate", ticket: value }));
                socket.send(this.options.serializer(createMessage(ticket)));
            } else {
                this.markAuthenticated(undefined, event as any);
            }
            this.options.onOpen?.(event);
            this.emit("open", event);
        };

        socket.onmessage = event => {
            const parsedData = this.options.parser(event);
            if (this.options.authentication && !this.authenticated) {
                const isSuccess = this.options.authentication.isSuccess || ((data: any) => data?.type === "authenticated");
                if (!isSuccess(parsedData)) {
                    return;
                }
                this.markAuthenticated(parsedData, event);
            }
            this.options.onMessage?.(parsedData, event);
            this.emit("message", event);
        };

        socket.onerror = event => {
            this.options.onError?.(event);
            this.emit("error", event);
        };

        socket.onclose = event => {
            if (this.socket !== socket) {
                return;
            }
            this.clearHeartbeatTimer();
            this.authenticated = false;
            this.options.onClose?.(event);
            this.emit("close", event);

            if (!this.manuallyClosed) {
                this.tryReconnect(event);
            }
        };

        return socket;
    }

    send(data: WebSocketSendData) {
        if (!this.isOpen() || !this.authenticated) {
            throw new Error("WebSocket连接关闭");
        }

        const payload = this.options.serializer(data);
        this.socket?.send(payload);
    }

    sendJSON(data: Record<string, any> | Array<any>) {
        this.send(data);
    }

    close(code?: number, reason?: string) {
        this.manuallyClosed = true;
        this.authenticated = false;
        this.connectSequence += 1;
        this.clearHeartbeatTimer();
        this.clearReconnectTimer();
        this.socket?.close(code, reason);
    }

    destroy(code?: number, reason?: string) {
        this.close(code, reason);
        this.socket = null;
        this.removeAllListeners();
    }

    reconnect() {
        this.close();
        this.manuallyClosed = false;
        void this.connect();
    }

    isOpen() {
        return this.socket?.readyState === WebSocket.OPEN;
    }

    isAuthenticated() {
        return this.isOpen() && this.authenticated;
    }

    getReadyState() {
        return this.socket?.readyState ?? WebSocket.CLOSED;
    }

    getSocket() {
        return this.socket;
    }

    on<T extends WebSocketEventName>(eventName: T, listener: WebSocketListener<T>) {
        this.listeners[eventName].add(listener as WebSocketListener<any>);
        return () => this.off(eventName, listener);
    }

    off<T extends WebSocketEventName>(eventName: T, listener: WebSocketListener<T>) {
        this.listeners[eventName].delete(listener as WebSocketListener<any>);
    }

    private emit<T extends WebSocketEventName>(eventName: T, payload: WebSocketListenerMap[T]) {
        this.listeners[eventName].forEach((listener: any) => {
            (listener as WebSocketListener<T>)(payload);
        });
    }

    private tryReconnect(event?: CloseEvent | Event | null) {
        if (!this.options.reconnect) {
            return;
        }

        if (this.reconnectTimer !== null) {
            return;
        }

        if (this.reconnectCount >= this.options.maxReconnectCount) {
            this.options.onReconnectError?.(event as Event);
            return;
        }

        if (this.options.shouldReconnect && !this.options.shouldReconnect(event)) {
            return;
        }

        this.reconnectCount += 1;
        this.options.onReconnect?.(this.reconnectCount);
        this.emit("reconnect", { count: this.reconnectCount });
        this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            void this.connect();
        }, this.options.reconnectInterval);
    }

    private markAuthenticated(data: any, event: MessageEvent) {
        this.authenticated = true;
        this.reconnectCount = 0;
        this.startHeartbeat();
        this.options.onAuthenticated?.(data, event);
    }

    private startHeartbeat() {
        this.clearHeartbeatTimer();

        if (!this.options.heartbeatInterval || this.options.heartbeatInterval <= 0) {
            return;
        }

        this.heartbeatTimer = window.setTimeout(() => {
            if (!this.isOpen()) {
                return;
            }

            const heartbeatMessage: any = typeof this.options.heartbeatMessage === "function" ? this.options.heartbeatMessage() : this.options.heartbeatMessage;
            this.socket?.send(heartbeatMessage);
            this.startHeartbeat();
        }, this.options.heartbeatInterval);
    }

    private clearHeartbeatTimer() {
        if (this.heartbeatTimer !== null) {
            window.clearTimeout(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }

    private clearReconnectTimer() {
        if (this.reconnectTimer !== null) {
            window.clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
    }

    private removeAllListeners() {
        (Object.keys(this.listeners) as WebSocketEventName[]).forEach(eventName => {
            this.listeners[eventName].clear();
        });
    }
}

export function createWebSocketClient(options: WebSocketClientOptions) {
    return new WebSocketClient(options);
}

export default WebSocketClient;
