FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY next.config.js ./
COPY app ./app
COPY lib ./lib
COPY public ./public
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --chown=node:node --from=builder /app ./
USER node
EXPOSE 3000
CMD ["npm", "start"]
