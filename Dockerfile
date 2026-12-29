# Railway deployment. Local development uses the separate Compose services.
FROM node:22-alpine AS site
WORKDIR /app
ARG ORCA_PUBLIC_URL
ENV NEXT_TELEMETRY_DISABLED=1 ORCA_STATIC_EXPORT=1
COPY Orca-Platform/frontend/package.json Orca-Platform/frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY Orca-Platform/frontend/ ./
RUN npm run build

FROM maven:3.9.9-eclipse-temurin-21 AS spring
WORKDIR /app
COPY Orca-Platform/backend/pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY Orca-Platform/backend/src ./src
RUN mvn -B -ntp -DskipTests package

FROM caddy:2.8-alpine AS edge
FROM eclipse-temurin:21-jre-alpine AS java
FROM postgres:16-alpine
RUN apk add --no-cache libstdc++ zlib fontconfig && addgroup -S orca && adduser -S -G orca orca
COPY --from=java /opt/java/openjdk /opt/java/openjdk
COPY --from=site /usr/local/bin/node /usr/local/bin/node
COPY --from=edge /usr/bin/caddy /usr/bin/caddy
COPY --from=site /app/out/ /srv/site/
COPY --from=spring /app/target/orca-platform-backend-*.jar /srv/app.jar
COPY Orca-Automation/05_SEED_LIVE_USERS_AND_DB_MEDIA.mjs /srv/Orca-Automation/
COPY Orca-Automation/seed-media/ /srv/Orca-Automation/seed-media/
COPY Orca-Platform/tests/automation/fixtures/ /srv/Orca-Platform/tests/automation/fixtures/
COPY Orca-Platform/deploy/railway/ /srv/deploy/
WORKDIR /srv
ENV PGDATA=/data/postgres PORT=8080 XDG_CONFIG_HOME=/tmp/orca-config XDG_DATA_HOME=/tmp/orca-caddy
EXPOSE 8080
STOPSIGNAL SIGTERM
ENTRYPOINT ["/bin/sh","/srv/deploy/start.sh"]
