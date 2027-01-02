FROM --platform=$BUILDPLATFORM node:22-slim AS ui
WORKDIR /ui
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY frontend/ frontend/
RUN npm run build

FROM --platform=$BUILDPLATFORM rust:1-slim AS compile
ARG TARGETARCH
WORKDIR /src
COPY Cargo.lock Cargo.toml ./
COPY src/ src/
COPY web/ web/
COPY --from=ui /ui/web/ web/
RUN set -eu; \
    case "$TARGETARCH" in amd64) arch=x86_64 ;; arm64) arch=aarch64 ;; *) exit 1 ;; esac; \
    target="$arch-unknown-linux-musl"; \
    rustup target add "$target"; \
    RUSTFLAGS="-Clinker=rust-lld" cargo build --locked --release --target "$target"; \
    mkdir -p /output/data; \
    cp "target/$target/release/tempest" /output/meteo; \
    cp web/Manrope-LICENSE.txt /output/

FROM scratch
COPY --from=compile --chown=10001:10001 /output/ /
WORKDIR /data
USER 10001:10001
ENV METEO_LISTEN=0.0.0.0:8787 METEO_NAME="Masjid Massy"
EXPOSE 8787/tcp 8788/tcp 50222/udp
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s --retries=3 CMD ["/meteo", "--healthcheck"]
ENTRYPOINT ["/meteo"]
