# Container build for hosts that take a Dockerfile (Fly, Koyeb, a VPS...).
FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --omit=dev=false

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV AI_HUB_DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 3000
CMD ["npm", "start"]
