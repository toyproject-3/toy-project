# 1단계: 빌드 (JDK + Gradle로 실행 가능한 jar 만들기)
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY . .
RUN chmod +x gradlew && ./gradlew bootJar -x test --no-daemon

# 2단계: 실행 (JRE만 담아서 이미지 크기 줄이기)
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar
ENV TZ=Asia/Seoul
EXPOSE 8080
# 서버 메모리를 아끼려고 힙 최대값 제한
CMD ["java", "-Xmx400m", "-jar", "app.jar"]
