# friendnet production image.
# Build stage compiles TypeScript; runtime stage carries only production deps.
# Views/public are resolved from process.cwd() at runtime, so the runtime
# image must contain src/views and public alongside dist (run from /app).

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src
COPY scripts ./scripts
RUN npx prisma generate && npm run build

FROM node:22-slim
ENV NODE_ENV=production
# Containers must listen beyond loopback for the compose port mapping to work.
ENV HOST=0.0.0.0
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY prisma ./prisma
# prisma generate writes the client + query engine into node_modules
RUN npx prisma generate
COPY --from=build /app/dist ./dist
COPY src/views ./src/views
COPY public ./public
COPY docker-entrypoint.sh ./
# uploads/ and logs/ are volumes; create them owned by the runtime user so the
# named volumes inherit sane permissions on first use.
RUN mkdir -p uploads logs && chown -R node:node /app
USER node
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
