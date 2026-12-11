// lib/live/mirror.ts — 23.9 Canlı derse yansıt (Socket.io olayları)
// Öğretmen sunum ekranındaki tahtayı (anlatım, soru, bota karşı oyun) o dersin sınıfındaki öğrencilere canlı yayınlar.
//   mirror:host  {lessonId}            → öğretmen yayını başlatır (sınıfı yönetebilmeli); öğrencilere bildirim
//   mirror:state {lessonId, ...durum}  → sadece yayını başlatan; durum süzülür ve izleyicilere gönderilir
//   mirror:stop  {lessonId}            → yayın biter, izleyicilere "mirror:ended"
//   mirror:watch {lessonId}            → öğrenci izlemeye başlar (o sınıfta olmalı); son durum hemen gelir
// Odalar: "mirror:<id>:host" (öğretmenin sekmeleri), "mirror:<id>:watch" (izleyenler)
// Öğretmenin bütün sekmeleri kapanırsa 60 sn bekler, dönmezse yayın biter.

import type { Server, Socket } from "socket.io";
import { prisma } from "../tenant-db";
import { cleanMirrorState, mirrorAccess, mirrors } from "../mirror";

type Me = { userId: string; name: string; clubId: string; role: string };
type Ack = (r: { ok: boolean; error?: string; viewers?: number; state?: unknown; title?: string }) => void;
const safeAck = (a: unknown): Ack => (typeof a === "function" ? (a as Ack) : () => {});
const idOf = (p: unknown) => (p && typeof p === "object" && typeof (p as { lessonId?: unknown }).lessonId === "string" ? (p as { lessonId: string }).lessonId : "");

const HOST_GRACE_MS = 60_000;
const hostGone = new Map<string, NodeJS.Timeout>();

export function registerMirror(io: Server, socket: Socket, me: Me) {
  const usersIn = (room: string) => {
    const ids = new Set<string>();
    for (const s of io.sockets.adapter.rooms.get(room) ?? []) {
      const u = io.sockets.sockets.get(s)?.data.me as Me | undefined;
      if (u) ids.add(u.userId);
    }
    return ids;
  };
  const sendViewers = (lessonId: string) => io.to(`mirror:${lessonId}:host`).emit("mirror:viewers", { lessonId, viewers: usersIn(`mirror:${lessonId}:watch`).size });

  function end(lessonId: string) {
    if (!mirrors.delete(lessonId)) return;
    io.to(`mirror:${lessonId}:watch`).emit("mirror:ended", { lessonId });
    io.to(`mirror:${lessonId}:host`).emit("mirror:ended", { lessonId });
  }

  socket.on("mirror:host", async (p: unknown, ack: unknown) => {
    const reply = safeAck(ack);
    const lessonId = idOf(p);
    const acc = lessonId ? await mirrorAccess(me, lessonId) : null;
    if (!acc?.canHost) return reply({ ok: false, error: "Bu dersi yansıtma yetkin yok." });
    clearTimeout(hostGone.get(lessonId));
    hostGone.delete(lessonId);
    const existing = mirrors.get(lessonId);
    if (existing && existing.hostUserId !== me.userId) return reply({ ok: false, error: "Bu ders başka bir eğitmen tarafından yansıtılıyor." });
    if (!existing) {
      mirrors.set(lessonId, { lessonId, clubId: me.clubId, groupId: acc.lesson.groupId, groupName: acc.lesson.group.name, hostUserId: me.userId, startedAt: Date.now(), state: null });
      // Sınıftaki öğrencilerin zili yenilensin (bildirim listesinde "Canlı ders" en üstte çıkar)
      const members = await prisma.groupMember.findMany({ where: { groupId: acc.lesson.groupId }, select: { userId: true } });
      for (const m of members) io.to(`user:${m.userId}`).emit("notify", { text: `📡 Canlı ders başladı: ${acc.lesson.group.name}` });
    }
    await socket.join(`mirror:${lessonId}:host`);
    reply({ ok: true, viewers: usersIn(`mirror:${lessonId}:watch`).size });
  });

  socket.on("mirror:state", (p: unknown) => {
    const lessonId = idOf(p);
    const m = mirrors.get(lessonId);
    if (!m || m.hostUserId !== me.userId || m.clubId !== me.clubId || !socket.rooms.has(`mirror:${lessonId}:host`)) return;
    const state = cleanMirrorState((p as { state?: unknown }).state);
    if (!state) return;
    m.state = state;
    io.to(`mirror:${lessonId}:watch`).emit("mirror:state", { lessonId, state });
  });

  socket.on("mirror:stop", (p: unknown) => {
    const lessonId = idOf(p);
    const m = mirrors.get(lessonId);
    if (m && m.hostUserId === me.userId && m.clubId === me.clubId) end(lessonId);
  });

  socket.on("mirror:watch", async (p: unknown, ack: unknown) => {
    const reply = safeAck(ack);
    const lessonId = idOf(p);
    const acc = lessonId ? await mirrorAccess(me, lessonId) : null;
    if (!acc?.canWatch) return reply({ ok: false, error: "Bu dersi izleme yetkin yok." });
    await socket.join(`mirror:${lessonId}:watch`);
    const m = mirrors.get(lessonId);
    reply({ ok: true, state: m?.state ?? null, title: acc.lesson.group.name });
    sendViewers(lessonId);
  });

  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      const parts = room.split(":");
      if (parts[0] !== "mirror") continue;
      const lessonId = parts[1];
      setTimeout(() => {
        if (parts[2] === "watch") sendViewers(lessonId);
        // Öğretmenin son sekmesi de kapandıysa bir süre bekle, dönmezse yayını bitir
        if (parts[2] === "host" && !io.sockets.adapter.rooms.get(room)?.size && mirrors.has(lessonId)) {
          hostGone.set(lessonId, setTimeout(() => {
            hostGone.delete(lessonId);
            if (!io.sockets.adapter.rooms.get(room)?.size) end(lessonId);
          }, HOST_GRACE_MS));
        }
      }, 0);
    }
  });
}

