# Production image for the ChessNova API.
# Build:  docker build -t chessnova-backend ./backend
# Run:    see docker-compose.yml and the environment variables in README.md
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
# Tests run in CI (they need an in-process PostgreSQL); the image build only packages.
RUN ./mvnw -B -q -DskipTests package && cp target/backend-*.jar app.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 chessnova
COPY --from=build /app/app.jar app.jar
USER chessnova
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"
# Health check for the hosting platform: GET /actuator/health (liveness/readiness under /actuator/health/*)
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
