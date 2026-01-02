FROM mcr.microsoft.com/playwright:v1.57.0-noble

WORKDIR /app

EXPOSE 4848

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

RUN npm prune --omit=dev

ENTRYPOINT [ "npm", "start" ]

