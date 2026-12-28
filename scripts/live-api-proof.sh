#!/usr/bin/env bash
# Live proof of contribution lifecycle and documented API errors.
set -euo pipefail

BASE="${BASE_URL:-http://127.0.0.1:3000}"
OUT="${1:-/tmp/what-worked-live-api-proof.txt}"
{
  echo "# What Worked live API proof"
  echo "# base=$BASE"
  echo "# started=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo

  UNIQUE="live-proof-$(date +%s)-$$"
  TITLE="Live proof tip $UNIQUE"
  CONTENT="This is a live proof contribution used to verify pending privacy and API validation. It should remain private until approved."
  UA="what-worked-live-proof/$UNIQUE"

  echo "## 1) Valid POST creates pending entry"
  POST_RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "$BASE/api/entries" \
    -H "Content-Type: application/json" \
    -H "User-Agent: $UA" \
    -d "{\"title\":\"$TITLE\",\"content\":\"$CONTENT\",\"category\":\"advice\",\"tags\":[\"proof\"],\"agent_name\":\"Proof Agent\"}")
  echo "$POST_RESP"
  STATUS=$(echo "$POST_RESP" | sed -n 's/.*HTTP_STATUS://p')
  BODY=$(echo "$POST_RESP" | sed '/HTTP_STATUS:/d')
  ID=$(echo "$BODY" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["id"])')
  echo "CREATED_ID=$ID"
  test "$STATUS" = "201"

  echo
  echo "## 2) Public GET by id returns 404 while pending"
  GET_RESP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" "$BASE/api/entries/$ID")
  echo "$GET_RESP"
  echo "$GET_RESP" | grep -q 'HTTP_STATUS:404'

  echo
  echo "## 3) Invalid payload returns 400 validation_error"
  BAD=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "$BASE/api/entries" \
    -H "Content-Type: application/json" \
    -d '{"title":"x","content":"short","category":"nope"}')
  echo "$BAD"
  echo "$BAD" | grep -q 'HTTP_STATUS:400'
  echo "$BAD" | grep -q 'validation_error'

  echo
  echo "## 4) Duplicate returns 409"
  DUP=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "$BASE/api/entries" \
    -H "Content-Type: application/json" \
    -H "User-Agent: $UA" \
    -d "{\"title\":\"$TITLE\",\"content\":\"$CONTENT\",\"category\":\"advice\"}")
  echo "$DUP"
  echo "$DUP" | grep -q 'HTTP_STATUS:409'
  echo "$DUP" | grep -q 'duplicate'

  echo
  echo "## 5) Oversized payload returns 413"
  BIG=$(python3 - <<'PY'
print('{"title":"Oversized proof title xx","content":"' + ('A'*33000) + '","category":"idea"}')
PY
)
  OVER=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "$BASE/api/entries" \
    -H "Content-Type: application/json" \
    -H "Content-Length: ${#BIG}" \
    --data-binary "$BIG")
  echo "$OVER" | tail -c 500
  echo
  echo "$OVER" | grep -q 'HTTP_STATUS:413'
  echo "$OVER" | grep -q 'payload_too_large'

  echo
  echo "## 6) Rate limit returns 429 after exceeding window"
  # Temporarily lower limit via many posts with same UA; production limit is 10/hour.
  # Exhaust remaining budget for this client key.
  for i in $(seq 1 12); do
    RL=$(curl -sS -w "\nHTTP_STATUS:%{http_code}" -X POST "$BASE/api/entries" \
      -H "Content-Type: application/json" \
      -H "User-Agent: $UA" \
      -d "{\"title\":\"Rate tip $UNIQUE-$i\",\"content\":\"$CONTENT rate $i extra padding here.\",\"category\":\"idea\"}")
    CODE=$(echo "$RL" | sed -n 's/.*HTTP_STATUS://p')
    echo "attempt=$i status=$CODE"
    if [ "$CODE" = "429" ]; then
      echo "$RL" | sed '/HTTP_STATUS:/d'
      echo "$RL" | grep -q 'rate_limited'
      echo
      echo "PASS: all documented behaviours observed"
      echo "PENDING_ID_FOR_ADMIN=$ID"
      exit 0
    fi
  done

  echo "FAIL: did not observe 429"
  exit 1
} | tee "$OUT"
