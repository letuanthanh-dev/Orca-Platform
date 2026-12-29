FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /workspace
ENV MAVEN_OPTS="-Dhttp.keepAlive=false -Dmaven.wagon.http.pool=false -Dmaven.wagon.http.retryHandler.count=3"
COPY pom.xml .
RUN mvn dependency:go-offline -B || true
COPY src ./src
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S orca && adduser -S orca -G orca && mkdir -p /var/lib/orca/uploads && chown -R orca:orca /var/lib/orca
USER orca
COPY --from=builder /workspace/target/orca-platform-backend-2.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
