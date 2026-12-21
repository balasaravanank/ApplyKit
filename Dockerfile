FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
WORKDIR /app
ENV NODE_ENV=production
COPY --chmod=0555 api/index.html api/access.mjs api/gateway.mjs ./api/
COPY --chmod=0555 tools/demo.html ./tools/
COPY --chmod=0555 store/privacy.html ./store/
USER 1000:1000
ENTRYPOINT ["node"]
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","api/gateway.mjs"]
