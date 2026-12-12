FROM public.ecr.aws/docker/library/node:22-slim
WORKDIR /app
# dist and node_modules are built beforehand by `npm run bot:build`, so the image needs no network to build
COPY package.json ./
COPY node_modules ./node_modules
COPY dist ./dist
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "dist/index.js"]
