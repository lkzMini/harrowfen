FROM node:22-alpine
WORKDIR /app
COPY web ./web
COPY server ./server
RUN mkdir /world && chown node /world
USER node
ENV HARROWFEN_DATA=/world
VOLUME /world
EXPOSE 7777
CMD ["node", "server/server.mjs"]
