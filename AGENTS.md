# Agent Guidelines & Database Rules

## Supabase Table Creation & Access Rules

새로운 데이터베이스 테이블을 생성하거나 액세스 권한을 설정할 때는 항상 아래 규칙을 반드시 준수합니다.

### 1. 명시적 권한 부여 (GRANT Statements)
PostgREST API를 통해 테이블에 접근할 수 있도록 `anon` 및 `authenticated` 역할에 대해 명시적인 `GRANT` SQL 문을 반드시 포함합니다.

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <table_name> TO anon, authenticated;
-- 필요 시 시퀀스 권한도 함께 부여
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
```

### 2. RLS(Row Level Security) 활성화 및 정책(Policy) 설정
- 모든 테이블은 반드시 RLS를 활성화(`ENABLE ROW LEVEL SECURITY`)합니다.
- 인증된 사용자(`authenticated`)만 읽고 쓸 수 있도록 Policy를 함께 작성합니다. (공개 읽기 등이 필요한 특정 테이블은 요구사항에 따라 조정)

```sql
-- RLS 활성화
ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;

-- 인증된 사용자(authenticated) 전용 읽기/쓰기 정책 예시
CREATE POLICY "Authenticated users can select"
ON <table_name>
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert"
ON <table_name>
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update"
ON <table_name>
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Authenticated users can delete"
ON <table_name>
FOR DELETE
TO authenticated
USING (true);
```
*(개인 소유 리소스의 경우 `auth.uid() = user_id` 조건 적용)*

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
