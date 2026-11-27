"use client";
// Tarayıcı tarafı Socket.io bağlantısı. Cookie (httpOnly JWT) aynı adrese giderken otomatik gönderilir;
// sunucu bağlantıda doğrular. Sunucu "ready" gönderene kadar olay gönderilmez.

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type Ready = { userId: string; name: string; role: string; ongoingGameId: string | null };

export function useLiveSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const s = io({ path: "/socket.io", transports: ["websocket"] });
    s.on("ready", (r: Ready) => {
      setError(null);
      setReady(r);
    });
    s.on("auth:error", (m: string) => setError(m));
    s.on("disconnect", () => setReady(null));
    s.on("connect_error", () => setError("Canlı sunucuya bağlanılamadı. Sayfayı yenile."));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- bağlantı nesnesi efektte oluşturulmalı
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, []);

  return { socket: ready ? socket : null, me: ready, error };
}
