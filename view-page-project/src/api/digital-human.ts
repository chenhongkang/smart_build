import axios from "axios";

export const DEFAULT_DIGITAL_HUMAN_SERVICE_URL = "https://111.4.141.154:7221";
export const DIGITAL_HUMAN_AVATAR_ID = "wangfang";
export const DIGITAL_HUMAN_VOICE_ID = "voicepkg:wangfang";

export interface DigitalHumanOptions {
    serviceUrl: string;
    avatarId: string;
    voiceId: string;
}

export interface DigitalHumanAvatar {
    id: string;
    name?: string;
    ready?: boolean;
}

export interface DigitalHumanVoice {
    id: string;
    name?: string;
    type?: string;
    source?: string;
}

export interface DigitalHumanAvatarsResponse {
    avatars?: DigitalHumanAvatar[];
    default_avatar_id?: string;
}

export interface DigitalHumanVoicesResponse {
    voices?: DigitalHumanVoice[];
    default_voice_id?: string;
}

export interface DigitalHumanConfig {
    iceServers?: RTCIceServer[];
    webrtcTransparency?: {
        dataChannelEnabled?: boolean;
        dataChannelLabel?: string;
        dataChannelFps?: number;
        maskCodec?: string;
        chunkBytes?: number;
    };
    transparentPlayback?: {
        enabled?: boolean;
        keyColorRgb?: number[];
        keyTolerance?: number;
        keySoftness?: number;
    };
    sessionLifecycle?: {
        heartbeatIntervalSeconds?: number;
    };
    subtitleTransport?: {
        dataChannelEnabled?: boolean;
        dataChannelLabel?: string;
        websocketFallbackEnabled?: boolean;
    };
}

export interface DigitalHumanNarrationEvent {
    type: "narration_event";
    event_id: string;
    tag: string;
    name: string;
    attributes: Record<string, string>;
    params: any[];
    pause: boolean;
    media_time_seconds: number;
}

export interface DigitalHumanSocketPayload {
    type?: string;
    status?: string;
    text?: string;
    current_subtitle?: string;
    response_text?: string;
    message?: string;
    [key: string]: any;
}

interface StreamResponse {
    session_id?: string;
    status?: string;
}

export interface DigitalHumanApi {
    serviceUrl: string;
    socketBaseUrl: string;
    getAvatars(): Promise<DigitalHumanAvatarsResponse>;
    getVoices(): Promise<DigitalHumanVoicesResponse>;
    startStream(options: DigitalHumanOptions): Promise<StreamResponse>;
    getConfig(): Promise<DigitalHumanConfig>;
    offer(sessionId: string, offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit>;
    sendChat(text: string, sessionId: string, options: DigitalHumanOptions, aiData: Record<string, any>): Promise<void>;
    sessionCommand(sessionId: string, command: string): Promise<void>;
}

export function normalizeDigitalHumanServiceUrl(serviceUrl?: string) {
    const value = String(serviceUrl || "").trim() || DEFAULT_DIGITAL_HUMAN_SERVICE_URL;
    let parsedUrl: URL;
    try {
        parsedUrl = new URL(value);
    } catch {
        throw new Error("数字人服务地址格式不正确");
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("数字人服务地址仅支持 http 或 https 协议");
    }
    if (parsedUrl.search || parsedUrl.hash) {
        throw new Error("数字人服务地址不能包含查询参数或锚点");
    }
    return parsedUrl.toString().replace(/\/+$/, "");
}

export function createDigitalHumanApi(serviceUrl?: string): DigitalHumanApi {
    const normalizedServiceUrl = normalizeDigitalHumanServiceUrl(serviceUrl);
    const digitalHumanRequest = axios.create({
        baseURL: `${normalizedServiceUrl}/api`,
        timeout: 30000,
        withCredentials: true
    });
    const socketBaseUrl = `${normalizedServiceUrl.replace(/^http/i, "ws")}/ws/video`;

    return {
        serviceUrl: normalizedServiceUrl,
        socketBaseUrl,

        async getAvatars() {
            const response = await digitalHumanRequest.get<DigitalHumanAvatarsResponse>("/avatars");
            return response.data;
        },

        async getVoices() {
            const response = await digitalHumanRequest.get<DigitalHumanVoicesResponse>("/voices");
            return response.data;
        },

        async startStream(options: DigitalHumanOptions) {
            const response = await digitalHumanRequest.post<StreamResponse>("/stream/start", {
                avatar_id: options.avatarId,
                voice_id: options.voiceId,
                background_id: null
            });
            return response.data;
        },

        async getConfig() {
            const response = await digitalHumanRequest.get<DigitalHumanConfig>("/config");
            return response.data;
        },

        async offer(sessionId: string, offer: RTCSessionDescriptionInit) {
            const response = await digitalHumanRequest.post<RTCSessionDescriptionInit>(`/webrtc/offer/${encodeURIComponent(sessionId)}`, {
                sdp: offer.sdp,
                type: offer.type
            });
            return response.data;
        },

        async sendChat(text: string, sessionId: string, options: DigitalHumanOptions, aiData: Record<string, any>) {
            await digitalHumanRequest.post("/chat", {
                text,
                avatar_id: options.avatarId,
                voice_id: options.voiceId,
                background_id: null,
                use_llm: false,
                ai_data: aiData,
                stream_session_id: sessionId
            });
        },

        async sessionCommand(sessionId: string, command: string) {
            await digitalHumanRequest.post(`/sessions/${encodeURIComponent(sessionId)}/${command}`);
        }
    };
}
