# Server Dockerfile
FROM node:20-alpine
WORKDIR /app

# Install server dependencies
COPY server/package*.json ./server/
RUN cd server && npm ci --production

# Copy server source
COPY server ./server
WORKDIR /app/server

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "src/index.js"]
