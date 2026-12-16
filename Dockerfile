# Stage 1: build frontend assets
FROM node:24-bookworm-slim AS frontend
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: build Go binary with embedded views/migrations and built assets
FROM golang:1.27-bookworm AS backend
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend /src/public/build ./public/build
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o app .

# Stage 3: minimal runtime image
FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates postgresql-client \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=backend /src/app ./app
COPY --from=backend /src/public ./public
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x /app/app /app/docker-entrypoint.sh \
    && mkdir -p /app/storage/app/public /app/storage/app/private \
       /app/storage/framework/sessions /app/storage/framework/cache \
       /app/storage/framework/views /app/storage/logs

EXPOSE 8000
ENTRYPOINT ["/app/docker-entrypoint.sh"]
