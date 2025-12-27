#!/bin/bash

echo "🛑 Revisit 프로젝트 서버 종료 중..."

# 종료할 포트 목록 (Backend: 3001, Frontend Range: 5173-5179)
PORTS=(3001 {5173..5179})

for PORT in "${PORTS[@]}"; do
  # 해당 포트를 점유 중인 프로세스 ID(PID) 찾기
  PIDS=$(lsof -t -i:$PORT)
  
  if [ -n "$PIDS" ]; then
    # PID가 있으면 강제 종료
    echo "$PIDS" | xargs kill -9
    echo "✅ Port $PORT (PID: $PIDS) 종료 완료"
  else
    echo "ℹ️  Port $PORT 는 실행 중이 아닙니다."
  fi
done

echo "👋 모든 서버가 깨끗하게 종료되었습니다."
