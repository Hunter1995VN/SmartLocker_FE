import * as signalR from '@microsoft/signalr';
import { resolveApiBaseUrl, tokenStore } from '../api/client';

export type NotificationChannel = 'user' | 'ops';

type Listener = () => void;

class NotificationSignalRService {
    private connection: signalR.HubConnection | null = null;
    private startingPromise: Promise<void> | null = null;
    private activeToken: string | null = null;
    private userListeners = new Set<Listener>();
    private opsListeners = new Set<Listener>();

    subscribe(channel: NotificationChannel, listener: Listener): () => void {
        const set = channel === 'ops' ? this.opsListeners : this.userListeners;
        set.add(listener);
        void this.ensureConnected();

        return () => {
            set.delete(listener);
            if (this.userListeners.size === 0 && this.opsListeners.size === 0) {
                void this.disconnect();
            }
        };
    }

    private emit(channel: NotificationChannel) {
        const targets = channel === 'ops' ? this.opsListeners : this.userListeners;
        targets.forEach((fn) => {
            try {
                fn();
            } catch {
                // Ignore subscriber errors
            }
        });
    }

    private emitAll() {
        this.emit('user');
        this.emit('ops');
    }

    private async ensureConnected() {
        const token = tokenStore.get();
        if (!token) return;

        if (this.connection && this.activeToken === token) {
            return;
        }
        if (this.connection && this.activeToken !== token) {
            await this.disconnect();
        }
        if (this.startingPromise) {
            return this.startingPromise;
        }

        this.startingPromise = this.startInternal(token).finally(() => {
            this.startingPromise = null;
        });
        return this.startingPromise;
    }

    private async startInternal(token: string) {
        if (this.userListeners.size === 0 && this.opsListeners.size === 0) return;

        const baseUrl = await resolveApiBaseUrl();
        if (this.userListeners.size === 0 && this.opsListeners.size === 0) return;
        if (tokenStore.get() !== token) return;

        const connection = new signalR.HubConnectionBuilder()
            .withUrl(`${baseUrl}/hubs/locker`, {
                accessTokenFactory: () => tokenStore.get() ?? token,
                skipNegotiation: false,
                transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
            })
            .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
            .configureLogging(signalR.LogLevel.Warning)
            .build();

        this.connection = connection;
        this.activeToken = token;

        connection.on('NotificationsUpdated', () => {
            this.emitAll();
        });
        connection.on('OpsNotificationsUpdated', () => {
            this.emit('ops');
        });
        connection.onreconnected(() => {
            if (this.connection === connection) {
                this.emitAll();
            }
        });

        try {
            await connection.start();
            if (this.connection !== connection) {
                await connection.stop();
            }
        } catch {
            // Fallback polling remains active when SignalR is unavailable
            if (this.connection === connection) {
                this.connection = null;
                this.activeToken = null;
            }
        }
    }

    async disconnect() {
        const conn = this.connection;
        this.connection = null;
        this.activeToken = null;
        if (!conn) return;
        try {
            await conn.stop();
        } catch {
            // Ignore stop errors
        }
    }
}

export const notificationSignalR = new NotificationSignalRService();
