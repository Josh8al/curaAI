
FROM node:20-slim AS client-builder
WORKDIR /client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./


ENV REACT_APP_API_URL=/api
RUN npm run build

FROM node:20-slim
WORKDIR /usr/src/app

COPY server/package*.json ./
RUN npm ci --omit=dev

COPY server/ ./

COPY --from=client-builder /client/build ./client-build

ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "server.js"]
