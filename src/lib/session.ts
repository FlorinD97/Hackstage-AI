import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

// Simplified demo authentication: pick a persona, stored in an httpOnly cookie.
// Swap for Supabase Auth in production (see README).

export const SESSION_COOKIE = "fs_user";

export async function getSessionUser() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id) return null;
  return getDb().users.find((u) => u.id === id) ?? null;
}

export async function requireFan() {
  const u = await getSessionUser();
  if (!u || u.role !== "fan") redirect("/?as=fan");
  return u;
}

export async function requireArtist() {
  const u = await getSessionUser();
  if (!u || u.role !== "artist" || !u.artistId) redirect("/?as=artist");
  const artist = getDb().artists.find((a) => a.id === u.artistId)!;
  return { user: u, artist };
}
