# 프로젝트 실행 가이드 (Quick Start)

이 프로젝트를 실행하기 위해서는 **3개의 터미널 창**이 필요합니다.
아래 순서대로 명령어를 입력하여 실행해주세요.

## 1. 백엔드 서버 (Backend Server)
데이터베이스 및 API 서버를 실행합니다. (Port: 3001)

```bash
cd server
npm run dev
```

## 2. 관리자 페이지 (Admin Frontend)
병원 관리 패널을 실행합니다. (Port: 5173)

```bash
cd admin
npm run dev
```

## 3. 고객 제출 페이지 (Client Frontend)
병원 서류 제출 페이지를 실행합니다. (Port: 5174)

```bash
cd client
npm run dev
```

---

### 💡 접속 주소
*   **Admin**: [http://localhost:5173](http://localhost:5173)
*   **Client**: [http://localhost:5174](http://localhost:5174)
*   **API**: [http://localhost:3001](http://localhost:3001)

### ⚠️ 주의사항
*   만약 `Port is in use` 에러가 발생하면, 실행 중인 터미널을 모두 끄고 다시 순서대로 실행해주세요.
*   같은 네트워크 공유를 위해서는 `vite.config.js` 설정이 적용되어 있으므로 `http://[내_IP]:5173` 으로도 접속 가능합니다.

전체서버 닫기
./stop.sh