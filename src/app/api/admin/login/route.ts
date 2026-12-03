import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isUserAdminAllowed,
  getAdminPassword,
  createAdminSessionToken,
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
} from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 1. Supabase 로그인 사용자 확인
    if (!user) {
      return NextResponse.json(
        { message: "인증되지 않은 사용자입니다. 먼저 Google 로그인을 진행해 주세요." },
        { status: 401 }
      );
    }

    // 2. 서버 관리자 허용 목록 확인
    if (!isUserAdminAllowed(user.id)) {
      return NextResponse.json(
        { message: "관리자 권한이 없는 계정입니다." },
        { status: 403 }
      );
    }

    // 3. 재시도 제한(Rate Limit) 확인 (사용자 ID 기준)
    const rateLimitKey = `admin_login:${user.id}`;
    const rateStatus = checkRateLimit(rateLimitKey);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          message: `비밀번호 입력 시도가 너무 많습니다. ${rateStatus.waitSeconds}초 후에 다시 시도해 주세요.`,
        },
        { status: 429 }
      );
    }

    // 4. 요청 바디에서 비밀번호 확인
    const { password } = await req.json();
    if (!password) {
      return NextResponse.json(
        { message: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    // 5. 서버 환경변수 ADMIN_PASSWORD 확인
    const serverAdminPassword = getAdminPassword();
    if (!serverAdminPassword) {
      console.error("서버에 ADMIN_PASSWORD 환경변수가 설정되지 않았습니다.");
      return NextResponse.json(
        { message: "관리자 설정이 완료되지 않았습니다. 서버 관리자에게 문의하세요." },
        { status: 500 }
      );
    }

    // 6. 비밀번호 일치 검증
    if (password !== serverAdminPassword) {
      const failInfo = recordFailedAttempt(rateLimitKey);
      if (failInfo.isBlocked) {
        return NextResponse.json(
          { message: "비밀번호 5회 연속 실패로 인해 15분간 접근이 차단되었습니다." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          message: `비밀번호가 일치하지 않습니다. (남은 시도 횟수: ${failInfo.remainingAttempts}회)`,
        },
        { status: 401 }
      );
    }

    // 검증 성공: 실패 카운트 초기화
    resetRateLimit(rateLimitKey);

    // 7. 현재 로그인 사용자 ID에 바인딩된 30분 관리자 세션 토큰 생성
    const sessionToken = createAdminSessionToken(user.id);

    // 8. HttpOnly, SameSite, Secure(운영환경) 관리자 쿠키 발급
    const response = NextResponse.json(
      { success: true, message: "관리자 인증에 성공했습니다." },
      { status: 200 }
    );

    const isProduction = process.env.NODE_ENV === "production";

    response.cookies.set({
      name: ADMIN_SESSION_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    });

    return response;
  } catch (error: any) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { message: error.message || "관리자 인증 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
