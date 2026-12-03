import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { paymentKey, orderId, amount } = await req.json();

    if (!paymentKey || !orderId || amount === undefined || amount === null) {
      return NextResponse.json(
        { message: "필수 파라미터(paymentKey, orderId, amount)가 누락되었습니다." },
        { status: 400 }
      );
    }

    // 서버 전용 환경변수 (클라이언트에 절대 노출되지 않음)
    const secretKey =
      process.env.TOSS_SECRET_KEY || "test_sk_c19AUciad6l9V5Rw7OrfvvwI6YkD417dlx";

    // secretKey + ':' 형식으로 Base64 인코딩
    const basicAuth = Buffer.from(`${secretKey}:`).toString("base64");

    // 토스페이먼츠 결제 승인 API 엔드포인트 호출
    const response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount: Number(amount),
      }),
    });

    const data = await response.json();

    // 실패 시 오류 메시지와 함께 status 400 반환
    if (!response.ok) {
      console.error("Toss Payments confirm failed:", data);
      return NextResponse.json(
        {
          code: data.code || "PAYMENT_CONFIRM_FAILED",
          message: data.message || "결제 승인 처리에 실패했습니다.",
          error: data,
        },
        { status: 400 }
      );
    }

    // 성공 시 토스페이먼츠 응답을 그대로 JSON으로 반환 (status 200)
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    console.error("Payment confirm server error:", error);
    return NextResponse.json(
      {
        code: "SERVER_ERROR",
        message: error.message || "서버에서 결제 승인을 처리하지 못했습니다.",
      },
      { status: 400 }
    );
  }
}
