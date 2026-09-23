# Production image for the ChessNova web app (static files served by nginx).
# The API address is baked in at build time:
#   docker build -t chessnova-frontend \
#     --build-arg VITE_API_URL=https://api.example.com/api/v1 \
#     --build-arg VITE_WS_URL=wss://api.example.com/ws ./frontend
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ARG VITE_WS_URL
ENV VITE_API_URL=$VITE_API_URL VITE_WS_URL=$VITE_WS_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
