## 팀원 GitHub 사용 안내

### 1. 브랜치 운영

현재 GitHub 저장소: https://github.com/toyproject-3/toy-project

- `main`: 팀 공용 통합 브랜치
- `frontend`: 프론트엔드 작업 브랜치 (현재 코드 업로드 완료)
- `backend`: 백엔드 작업 브랜치 (예정)
- `ai`: AI 작업 브랜치 (예정)

**각 파트는 자신의 작업 브랜치에 코드를 올리고, `main` 브랜치에는 직접 push하지 않는 것을 권장합니다.**

브랜치 이름과 통합 방식은 팀원들과 협의 후 확정합니다.

### 2. 처음 프로젝트를 가져오는 경우

```bash
git clone https://github.com/toyproject-3/toy-project.git
cd toy-project
```

기존 브랜치 확인:

```bash
git branch -a
```

자신의 파트 브랜치가 아직 없다면:

```bash
git switch -c backend origin/main
```

위 명령어의 `backend`는 예시입니다. AI 파트라면 합의된 AI 브랜치 이름을 사용합니다.

### 3. 작업 내용 업로드하기

자신의 작업 브랜치에서 다음 명령어를 실행합니다.

```bash
git add .
git commit -m "feat: 작업 내용"
git push -u origin 브랜치이름
```

최초 업로드 이후에는 `git push`만 사용해도 됩니다.

### 4. 주의 사항

- 다른 파트 브랜치의 코드를 임의로 수정하거나 덮어쓰지 않기
- `git push --force` 사용하지 않기
- `.env`, API 키, 비밀번호 등 민감한 정보 업로드 금지
- `node_modules`, `dist`, 가상환경 폴더 등 생성 파일 업로드 금지
- 공통 코드 통합은 팀원들과 협의 후 Pull Request로 진행하기

### 5. 현재 프론트엔드 작업 현황

프론트엔드 코드는 `frontend` 브랜치에서 확인할 수 있습니다.

https://github.com/toyproject-3/toy-project/tree/frontend

현재 React + TypeScript + Vite 기반으로 개발 중이며, 백엔드 및 AI API는 추후 연동할 예정입니다.
