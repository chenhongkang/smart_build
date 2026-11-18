import { message } from "ant-design-vue";
import SockJS from "sockjs-client/dist/sockjs.min.js";
import Stomp from "stompjs";
import Cookies from "js-cookie";

interface MessageHandler {
    (data: { host: unknown; sn: string }): void;
}

interface Subscription {
    unsubscribe: () => void;
}

interface Listener {
    sn: string;
    name: string;
    subscription: Subscription | null;
    handles: MessageHandler[];
}

interface CustomSocket {
    onopen: () => void;
    onclose: () => void;
    onerror: (error: string) => void;
    close: () => void;
}

interface StompClient {
    disconnect: () => void;
    connected: boolean;
    subscribe: (path: string, f: (data: { body: string }) => void) => Subscription;
    send: (path: string, header: { [k: string]: string }, mes: string) => void;
}
export class XKSoceket {
    _url: string;
    _webSocketUrl: string;
    _accessToken: string;
    _tenantId: string;
    _socket: CustomSocket | null = null;
    _errorSize = 0;
    _stompClient: StompClient | null = null;
    _listenerList: {
        [k: string]: Listener | null;
    } = {};

    _init = false;
    _repreatSize = 0;
    _maxSize = 5;

    constructor(p: { url: string; accessToken: string; tenantId: string; webSocketUrl: string }) {
        const { url, accessToken, tenantId, webSocketUrl } = p;
        this._url = url;
        this._accessToken = accessToken;
        this._tenantId = tenantId;
        this._webSocketUrl = webSocketUrl;
    }

    initSocket() {
        this._socket = new SockJS(this._url);
        if (!this._socket) {
            return;
        }
        // 监听连接打开事件
        this._socket.onopen = function() {
            console.log("Connection opened");
        };

        // 监听连接关闭事件
        this._socket.onclose = function() {
            console.log("Connection closed");
        };

        // 监听连接错误事件
        this._socket.onerror = function(error: string) {
            console.error("Connection failed:", error);
        };

        const stompClient = Stomp.over(this._socket);
        stompClient.debug = null; // 关闭控制台打印
        stompClient.heartbeat.outgoing = 20000;
        stompClient.heartbeat.incoming = 0; // 客户端不从服务端接收心跳包
        stompClient.connect(
            {},
            () => {
                console.log("链接成功！");
                this._init = true;
                for (const key in this._listenerList) {
                    const listen = this._listenerList[key];
                    if (listen) {
                        const subscription = listen.subscription;
                        if (!subscription) {
                            this._subscription(listen);
                        }
                    }
                }
            },
            (err: string) => {
                console.log(err);
                this._init = false;
                // 第一次连接失败和连接后断开连接都会调用这个函数 此处调用重连，主动调用disconnect不会走这里
                if (this._repreatSize >= this._maxSize) {
                    return;
                }
            }
        );
        this._stompClient = stompClient;
    }

    close() {
        for (const key in this._listenerList) {
            const v = this._listenerList[key];
            if (v) {
                if (v.subscription) {
                    v.subscription.unsubscribe();
                }
                this._listenerList[key] = null;
            }
        }
        this._listenerList = {};
        this._stompClient?.disconnect();
        this._socket?.close();
        this._init = false;
        const sockets = <{ [k: string]: XKSoceket | null }>(window as any).xkSockets;
        sockets[this._webSocketUrl] = null;
    }

    // 监听无人机实时信息
    registerDeviceOsdHandler(sn: string, handle: MessageHandler, deviceType?: string) {
        if (!this._socket) {
            message.warn("socket未初始化");
            return;
        }
        if (!sn) {
            message.warn("缺少设备sn");
            return;
        }
        const tenantId = this._tenantId;
        if (!tenantId) {
            message.warn("缺少组织编码");
            return;
        }
        const event = deviceType ?? "device_detail_info";
        const path = `/topic/${tenantId}/${event}/${sn}`;
        this._registerHandler(path, handle, sn);
    }

    // 取消监听无人机实时信息
    unregisterDeviceOs(sn: string, type?: string) {
        if (!this._socket) {
            message.warn("socket未初始化");
            return;
        }
        if (!sn) {
            message.warn("缺少设备sn");
            return;
        }
        const tenantId = this._tenantId;
        if (!tenantId) {
            message.warn("缺少组织编码");
            return;
        }
        const path = `/topic/${tenantId}/device_detail_info/${sn}`;
        this._unregister(path);
    }

    // 监听所有设备列表
    registerAllDevice(handle: MessageHandler) {
        if (!this._socket) {
            message.warn("socket未初始化");
            return;
        }
        const tenantId = this._tenantId;
        if (!tenantId) {
            message.warn("缺少组织编码");
            return;
        }
        const path = `/topic/${tenantId}/device_update_topo`;
        this._registerHandler(path, handle, "所有设备");
    }

    // 取消监听所有设备列表
    unregisterAllDevice() {
        if (!this._socket) {
            message.warn("socket未初始化");
            return;
        }
        const tenantId = this._tenantId;
        if (!tenantId) {
            message.warn("缺少组织编码");
            return;
        }
        const path = `/topic/${tenantId}/device_update_topo`;
        this._unregister(path);
    }

    private _registerHandler(path: string, handle: MessageHandler, sn: string) {
        const listener = this._listenerList[path];
        if (listener) {
            const handles = listener.handles;
            for (const h of handles) {
                if (handle === h) {
                    return;
                }
            }
            listener.handles.push(handle);
            return;
        }
        this._listenerList[path] = { sn, name: path, subscription: null, handles: [handle] };
        const newListener = this._listenerList[path];
        this._subscription(newListener);
    }

    private _subscription(listener: Listener | null) {
        if (!this._stompClient || !this._stompClient.connected) {
            return;
        }
        if (!listener || listener.subscription) {
            return;
        }
        const subscribe = this._stompClient.subscribe(listener.name, (data: { body: string }) => {
            const body = JSON.parse(data.body);
            const handles: MessageHandler[] = listener.handles || [];
            handles.forEach(h => {
                h(body);
            });
        });
        console.log(`${listener.sn}订阅成功`);
        listener.subscription = subscribe;
    }

    private _unregister(path: string) {
        const listener = this._listenerList[path];
        if (!listener) {
            return;
        }
        const subscription = listener.subscription;
        if (subscription) {
            subscription.unsubscribe();
        }
        this._listenerList[path] = null;
        console.log(`${listener.sn}取消订阅`);
    }
}

function getSocketURL(url: string) {
    if (!url) {
        return "";
    }
    const subfix = url.endsWith("/") ? "stomp-websocket" : "/stomp-websocket";
    if (url.includes("http") || url.includes("https")) {
        return `${url}${subfix}`;
    }
    const origin = window.location.origin;
    return `${origin}${url}${subfix}`;
}

export default function createSocket(p: { socketUrl: string; token: string; tenantId: string }) {
    const { socketUrl, token, tenantId } = p;
    const webSocketUrl = getSocketURL(socketUrl);
    const tid = (window as any).globalPara.xkTenantId || Cookies.get("tenantId") || tenantId;
    const accessToken = (window as any).globalPara.xkAccessToken || Cookies.get("admin_sso_token") || token;
    if (!accessToken || !webSocketUrl || !tenantId) {
        message.warn("创建实时通信失败，缺少token或未配置地址");
        return null;
    }
    const url = `${webSocketUrl}?x-auth-token=${accessToken}`;
    if (!(window as any).xkSockets) {
        (window as any).xkSockets = [];
    }
    const sockets = <{ [k: string]: XKSoceket }>(window as any).xkSockets;
    if (sockets[webSocketUrl]) {
        return sockets[webSocketUrl];
    }
    const socket = new XKSoceket({ url, webSocketUrl, accessToken, tenantId: tid });
    sockets[webSocketUrl] = socket;
    socket.initSocket();
    return socket;
}
