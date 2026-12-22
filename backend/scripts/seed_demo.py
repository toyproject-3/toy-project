"""
시연용 데이터 넣기 (EC2에서 실행)
  python3 backend/scripts/seed_demo.py

- 실제 API를 호출해서 넣기 때문에 번역도 실제 AI로 만들어진다 (DEV_LOGIN_ENABLED=true 일 때만 동작)
- Gemini 무료 등급 분당 호출 제한 때문에 AI를 부르는 요청 사이에 잠깐씩 쉰다 → 전체 2~3분
- 질문이 이미 있으면 중복을 막기 위해 멈춘다 (먼저 reset_demo.sql로 비우기)
"""
import json
import sys
import time
import urllib.error
import urllib.request

BASE = "http://localhost:8080"
AI_WAIT = 5  # AI 호출 사이 대기(초)


def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        err = json.load(e)
        raise SystemExit(f"실패: {method} {path} → {e.code} {err.get('code')} {err.get('message')}")


def login(name, role, language):
    return call("POST", "/api/auth/dev-login", {"name": name, "role": role, "language": language})["data"]["accessToken"]


# ---------- 사용자 ----------
users = {
    "emma": login("Emma", "exchange", "en"),
    "lina": login("李娜", "exchange", "zh"),
    "anu": login("Ану", "exchange", "mn"),
    "seong": login("김성신", "local", "ko"),
    "sujeong": login("박수정", "local", "ko"),
    "unjeong": login("이운정", "local", "ko"),
}

if call("GET", "/api/questions?size=1", token=users["emma"])["data"]["totalElements"] > 0:
    raise SystemExit("이미 질문이 있어요. 중복을 막기 위해 멈춥니다. (reset_demo.sql로 먼저 비우세요)")

# ---------- 질문 · 답변 · 댓글 ----------
# (작성자, 카테고리, 제목, 본문, [(답변자, 답변, [(댓글 작성자, 댓글)])], 채택할 답변 번호 또는 None)
QNA = [
    ("emma", "수강신청", "Can I add a course after the registration period?",
     "I missed a class I really wanted during course registration. Is there any way to add it later?",
     [("seong", "네! 학기 초에 '수강 정정 기간'이 따로 있어요. 그때 빈자리가 생기면 추가할 수 있으니 포털을 자주 확인해 보세요.",
       [("emma", "Thank you! I'll check the portal every day."),]),
      ("sujeong", "정정 기간에도 자리가 없으면 교수님께 메일로 '수강 허가'를 요청해 볼 수도 있어요.", [])],
     0),
    ("lina", "학사", "交换生可以申请学校的奖学金吗？",
     "我是这学期来的交换生，想知道交换生能不能申请奖学金，需要什么条件？",
     [("unjeong", "교환학생 대상 장학금은 국제교류팀에서 따로 공지해요. 학교 홈페이지 공지사항에서 '교환학생 장학금'으로 검색해 보세요!",
       [("lina", "谢谢！我去看看公告。")])],
     0),
    ("anu", "생활", "Сургуулийн ойролцоо хямд хоолны газар байна уу?",
     "Оюутнууд ихэвчлэн хаана хооллодог вэ? Хямд, амттай газар санал болгооч.",
     [("seong", "학생식당이 제일 저렴해요! 학교 앞에도 학생 할인해 주는 분식집이 많아서 '학교 앞 분식'이라고 하면 다 알아요.",
       [("anu", "Баярлалаа! Маргааш очиж үзье.")]),
      ("unjeong", "시험 기간에는 학생회에서 간식 행사도 하니까 학교 인스타그램을 팔로우해 두세요 :)", [])],
     None),
    ("emma", "생활", "Where can I print documents on campus?",
     "I need to print my assignment for tomorrow's class. Where can students print on campus?",
     [("sujeong", "도서관에 학생용 프린터가 있어요. 학생증을 찍고 충전해서 쓰면 돼요.",
       [("emma", "Perfect, I'll go to the library then!")])],
     0),
    ("lina", "수강신청", "选课时的“关心课程”是什么意思？",
     "选课系统里有一个“关心课程”的功能，是什么意思？一定要用吗？",
     [("seong", "'관심강좌 담기'는 수강신청 전에 듣고 싶은 과목을 장바구니처럼 미리 담아두는 기능이에요. 미리 담아두면 실제 신청할 때 훨씬 빨라요!",
       [])],
     None),
    ("anu", "학사", "Хичээлээс хоцорвол ирцэд яаж нөлөөлөх вэ?",
     "Хичээлд хэдэн минут хоцорвол тасалсанд тооцдог вэ? Ирцийг хэрхэн тооцдогийг мэдмээр байна.",
     [("unjeong", "보통 교수님마다 기준이 달라서 첫 수업 때 안내해 주세요. 지각 3번이 결석 1번으로 처리되는 경우가 많아요.",
       [])],
     None),
    # 답변 없는 질문 → 홈 '답변을 기다리는 질문'
    ("emma", "학사", "Is there a language exchange program with Korean students?",
     "I'd love to practice Korean with local students. Does the school run any language exchange or buddy program?",
     [], None),
    ("lina", "생활", "学校附近哪里可以办手机卡？",
     "刚到韩国，还没有手机卡。学校附近有可以办手机卡的地方吗？需要带什么？",
     [], None),
]

question_ids = []
for i, (author, category, title, body, answers, accept) in enumerate(QNA, 1):
    q = call("POST", "/api/questions", {"category": category, "title": title, "body": body}, users[author])["data"]
    question_ids.append(q["id"])
    print(f"[{i}/{len(QNA)}] 질문: {title}")
    time.sleep(AI_WAIT)
    answer_ids = []
    for answerer, text, comments in answers:
        a = call("POST", f"/api/questions/{q['id']}/answers", {"body": text}, users[answerer])["data"]
        answer_ids.append(a["id"])
        time.sleep(AI_WAIT)
        for commenter, ctext in comments:
            call("POST", f"/api/answers/{a['id']}/comments", {"body": ctext}, users[commenter])
            time.sleep(AI_WAIT)
    if accept is not None:
        call("POST", f"/api/questions/{q['id']}/accept", {"answerId": answer_ids[accept]}, users[author])

# ---------- 조회수 · 좋아요 (인기 질문 TOP 3용) ----------
viewers = ["seong", "sujeong", "unjeong", "emma", "lina", "anu"]
popular = {0: 6, 1: 5, 2: 4, 3: 3}  # 질문 순서: 조회한 사람 수
for idx, n in popular.items():
    for v in viewers[:n]:
        call("GET", f"/api/questions/{question_ids[idx]}", token=users[v])
likes = {0: ["seong", "sujeong", "lina", "anu"], 1: ["unjeong", "emma", "anu"], 2: ["seong", "emma"], 3: ["lina"]}
for idx, likers in likes.items():
    for who in likers:
        try:
            call("POST", f"/api/questions/{question_ids[idx]}/like", token=users[who])
        except SystemExit:
            pass  # 본인 글 좋아요 등은 건너뜀

print("\n완료! 질문", len(question_ids), "개. 답변·댓글 번역은 몇 초~1분 안에 채워져요.")
