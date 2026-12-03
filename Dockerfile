FROM node:22-slim
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ARG NEXT_PUBLIC_ATTRIBUTION_CODE
ENV NEXT_PUBLIC_ATTRIBUTION_CODE=$NEXT_PUBLIC_ATTRIBUTION_CODE
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3000
# One container: the web app in the foreground, the indexer and settlement worker beside it
CMD ["sh", "-c", "pnpm worker & exec pnpm start -p 3000"]
