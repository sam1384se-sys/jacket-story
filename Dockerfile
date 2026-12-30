FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM nginx:1.30.9-alpine
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx-main.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
USER 101:101
ENTRYPOINT ["nginx"]
CMD ["-p", "/usr/share/nginx/", "-g", "daemon off;"]
