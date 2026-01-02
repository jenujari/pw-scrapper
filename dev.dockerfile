FROM mcr.microsoft.com/playwright:v1.57.0-noble

WORKDIR /app

EXPOSE 4848
EXPOSE 9229

COPY package*.json ./
RUN npm install

CMD ["npm", "run", "dev"]