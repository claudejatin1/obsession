FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY client client
COPY shared shared
COPY server server
COPY index.html ./
ENV PORT=8080 DATABASE_FILE=/data/screening.db
RUN mkdir /data && chown node /data
USER node
VOLUME /data
EXPOSE 8080
CMD ["node", "server/server.js"]
