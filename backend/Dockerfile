FROM rust:1-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends cmake clang && rm -rf /var/lib/apt/lists/*
WORKDIR /src

# Le dipendenze cambiano di rado: compilate da sole restano nella cache di Docker.
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs && touch src/lib.rs \
    && cargo build --release --locked && rm -rf src

COPY . .
RUN touch src/main.rs src/lib.rs && cargo build --release --locked

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl sqlite3 \
    && rm -rf /var/lib/apt/lists/* && useradd --system --uid 10001 matrimonio
WORKDIR /app
COPY --from=build /src/target/release/matrimonio-api ./
COPY lang ./lang
COPY public ./public
COPY storage ./storage
COPY avvio.sh ./
RUN chmod +x avvio.sh && chown -R matrimonio storage
USER matrimonio

ENV SERVER_HOST=0.0.0.0 SERVER_PORT=8000 LOG_CHANNEL=stderr LOG_LEVEL=info \
    DB_CONNECTION=sqlite \
    DATABASE_URL="sqlite:///app/storage/app/database.sqlite?mode=rwc&journal_mode=wal&busy_timeout=5000" \
    SESSION_DRIVER=database SESSION_LIFETIME=720 CACHE_STORE=database

HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --start-interval=1s \
    CMD curl -fsS http://127.0.0.1:8000/up || exit 1
CMD ["./avvio.sh"]
