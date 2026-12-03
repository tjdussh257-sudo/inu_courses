import crypto from "crypto";

// 관리자 세션 쿠키 이름
export const ADMIN_SESSION_COOKIE_NAME = "inu_admin_session";
// 세션 만료 시간 (30분)
export const ADMIN_SESSION_MAX_AGE = 30 * 60; // 30분 (초 단위)

/**
 * 환경 변수에서 관리자 허용 사용자 UUID 목록 조회
 */
export function getAdminUserIds(): string[] {
  const idsStr = process.env.ADMIN_USER_IDS || "";
  if (!idsStr.trim()) return [];
  return idsStr
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

/**
 * 특정 Supabase 사용자 ID가 관리자 허용 목록에 있는지 검사
 */
export function isUserAdminAllowed(userId: string | undefined | null): boolean {
  if (!userId) return false;
  const allowedIds = getAdminUserIds();
  return allowedIds.includes(userId);
}

/**
 * 환경 변수에서 관리자 비밀번호 조회
 */
export function getAdminPassword(): string | null {
  const pwd = process.env.ADMIN_PASSWORD;
  if (!pwd || !pwd.trim()) return null;
  return pwd.trim();
}

/**
 * 세션 토큰 서명용 비밀키
 */
function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "inu_fallback_secret_key";
}

/**
 * 관리자 세션 토큰 생성 (HMAC-SHA256 기반)
 * 형식: {userId}:{expiresAt}:{signature}
 */
export function createAdminSessionToken(userId: string): string {
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const payload = `${userId}:${expiresAt}`;
  const hmac = crypto.createHmac("sha256", getSessionSecret());
  hmac.update(payload);
  const signature = hmac.digest("hex");
  return `${payload}:${signature}`;
}

/**
 * 관리자 세션 토큰 검증
 * - 서명 일치 확인
 * - 만료 시간 확인
 * - 현재 로그인 사용자 ID와 일치 확인
 * - 관리자 허용 목록 포함 여부 확인
 */
export function verifyAdminSessionToken(
  token: string | undefined | null,
  currentUserId: string | undefined | null
): boolean {
  if (!token || !currentUserId) return false;
  if (!isUserAdminAllowed(currentUserId)) return false;

  const parts = token.split(":");
  if (parts.length !== 3) return false;

  const [tokenUserId, expiresAtStr, signature] = parts;
  if (tokenUserId !== currentUserId) return false;

  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Date.now() > expiresAt) return false;

  const payload = `${tokenUserId}:${expiresAtStr}`;
  const hmac = crypto.createHmac("sha256", getSessionSecret());
  hmac.update(payload);
  const expectedSignature = hmac.digest("hex");

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}

// 간단한 인메모리 재시도 제한 (Rate Limiter: 10분에 5회 실패 시 15분 차단)
interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
}
const rateLimitMap = new Map<string, RateLimitEntry>();

export function checkRateLimit(key: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry) {
    return { allowed: true };
  }

  if (entry.blockedUntil > now) {
    const waitSeconds = Math.ceil((entry.blockedUntil - now) / 1000);
    return { allowed: false, waitSeconds };
  }

  return { allowed: true };
}

export function recordFailedAttempt(key: string): { remainingAttempts: number; isBlocked: boolean } {
  const now = Date.now();
  let entry = rateLimitMap.get(key);

  if (!entry || entry.blockedUntil <= now) {
    entry = { attempts: 1, blockedUntil: 0 };
  } else {
    entry.attempts += 1;
  }

  const MAX_ATTEMPTS = 5;
  if (entry.attempts >= MAX_ATTEMPTS) {
    entry.blockedUntil = now + 15 * 60 * 1000; // 15분 차단
    rateLimitMap.set(key, entry);
    return { remainingAttempts: 0, isBlocked: true };
  }

  rateLimitMap.set(key, entry);
  return { remainingAttempts: MAX_ATTEMPTS - entry.attempts, isBlocked: false };
}

export function resetRateLimit(key: string): void {
  rateLimitMap.delete(key);
}
