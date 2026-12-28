FROM node:20-alpine

WORKDIR /app

# Install dependencies (use install so deploy works even if lockfile drifts)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

RUN mkdir -p uploads/profiles uploads/attachments uploads/screenshots uploads/documents uploads/logos uploads/misc

ENV NODE_ENV=production
EXPOSE 10000

CMD ["node", "server.js"]
