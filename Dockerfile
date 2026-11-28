FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json bun.lock* ./
RUN npm install --no-audit --no-fund
COPY . .
# Build a standalone Node server (the default target is a cloud worker that cannot run in a container).
ENV NITRO_PRESET=node-server
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
