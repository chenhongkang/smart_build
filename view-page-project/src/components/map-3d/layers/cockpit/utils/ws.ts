import SockJS from "sockjs-client/dist/sockjs.min.js";
import Stomp from "stompjs";
import { Credential } from "@/common/utils/credential";
interface Subscription {
    unsubscribe: () => void;
}

interface MessageHandler {
    (data: { host: unknown; sn: string }): void;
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

export default class EgovaSocket {
    _url: string;
    _socket: CustomSocket | null = null;
    _stompClient: StompClient | null = null;
    _initPromise: Promise<void>;
    _observers: Map<string, Subscription> = new Map();
    constructor(options: any) {
        const { url, token } = options;
        this._url = url;
        this._initPromise = this.createSocket(token);
    }

    private createSocket(token: string) {
        return new Promise<void>((resolve, reject) => {
            const socketUrl = `${this._url}?x-auth-token=${token}`;
            this._socket = new SockJS(socketUrl);

            if (!this._socket) {
                console.log("websocket创建失败!");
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
                (frame: string) => {
                    console.log("链接成功！");
                    console.log("Connected: " + frame);
                    resolve();
                },
                (err: string) => {
                    console.log(err);
                }
            );
            this._stompClient = stompClient;
        });
    }

    async subscribe(destination: string, handle: MessageHandler) {
        await this._initPromise;
        //订阅广播消息
        let observer = this._observers.get(destination);
        if (observer) {
            observer?.unsubscribe();
        }
        observer = this._stompClient?.subscribe(destination, (data: { body: string }) => {
            const body = JSON.parse(data.body);
            handle(body);
        });
        if (observer) {
            this._observers.set(destination, observer);
        }
    }

    destroy() {
        for (let ob of this._observers.values()) {
            ob?.unsubscribe();
        }
        this._stompClient?.disconnect();
    }
}
