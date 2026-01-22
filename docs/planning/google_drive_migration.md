# 구글 드라이브 파일 업로드 전환 계획서

## 1. 개요
현재 로컬 디스크에 저장되는 방식에서 구글 드라이브 API를 이용하여 파일을 업로드하고 다운로드할 수 있도록 변경합니다.
또한, 파일 업로드 시 병원명을 기준으로 폴더를 자동 생성하여 관리합니다.

## 2. 작업 순서

### 2.1 사전 준비
- Google Cloud Console에서 프로젝트 생성 및 Google Drive API 활성화
- 서비스 계정(Service Account) 생성 및 키 발급 (`credentials.json`)
- `server/` 경로에 `credentials.json` 파일 위치시키기
- 필요한 패키지 설치: `googleapis`

### 2.2 서버 구현

#### 2.2.1 Google Drive 서비스 모듈 구현 (`server/services/driveService.js`)
- 구글 인증 (Authentication) 처리
- **폴더 생성 로직**: 병원 이름으로 폴더 검색 후 없으면 생성, 있으면 해당 ID 반환
- **파일 업로드 로직**: 버퍼(Memory) 상태의 파일을 드라이브로 업로드
- **파일 권한 설정**: 필요한 경우 누구나 볼 수 있게 하거나 특정 권한 부여

#### 2.2.2 기존 라우트 수정 (`server/routes/*.js`)
- `multer` 설정을 `diskStorage`에서 `memoryStorage`로 변경 (파일을 디스크에 저장하지 않고 바로 드라이브로 보내기 위해)
- **계약서/문서 업로드 API (`contracts.js`, `documents.js`) 수정**:
    1. DB에서 병원 이름 조회
    2. Drive Service를 통해 병원명 폴더 ID 획득
    3. 해당 폴더에 파일 업로드
    4. 반환된 드라이브 파일 ID (또는 WebViewLink)를 DB에 저장 (`file_path` 컬럼 활용)

### 2.3 데이터베이스 저장 방식 변경
- 기존: `file_path` = 로컬 상대 경로 (예: `hospitalId/file.pdf`)
- 변경: `file_path` = Google Drive File ID (예: `1xHz...`)

### 2.4 다운로드/보기 방식 변경
- 기존: 정적 파일 제공 (`express.static`)
- 변경: 
    - Google Drive의 `webViewLink`를 클라이언트에 제공하여 바로 열기
    - 또는 서버가 스트림 중계 (Proxy)

## 3. 폴더 구조 예시 (Google Drive)
```
My Drive
└── [병원명 A]
    └── 2024-01-14_계약서.pdf
└── [병원명 B]
    └── 사업자등록증.jpg
```

## 4. 확인 사항
- 로컬에 이미 저장된 파일들은 이관하지 않고 유지할 것인지? (이번 계획은 신규 업로드부터 적용)
- `credentials.json` 보안 관리 (Git에 올리지 않도록 `.gitignore` 추가 필수)
