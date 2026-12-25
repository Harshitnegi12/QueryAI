# Builds the website, then one Python server that serves it together with the API.
FROM node:24-slim AS website
WORKDIR /website
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

FROM python:3.14-slim
WORKDIR /queryai/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend ./
COPY --from=website /website/dist /queryai/frontend/dist
RUN useradd --create-home queryai
USER queryai
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
