FROM node:22-alpine
WORKDIR /app
# Apple Wallet bileti imzası için (wallet.mjs)
RUN apk add --no-cache openssl
ENV NODE_ENV=production PORT=3000 DATA_DIR=/app/data
COPY package.json server.mjs wallet.mjs wallet-servis.mjs ./
COPY wallet/*.png ./wallet/
COPY public ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
