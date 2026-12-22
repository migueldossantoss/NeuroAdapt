FROM python:3.13-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 NEUROADAPT_ONLINE=1
RUN useradd --create-home app
WORKDIR /app
COPY requirements-render.txt .
RUN pip install --no-cache-dir -r requirements-render.txt
COPY neuroadapt.py .
USER app
RUN python neuroadapt.py --preparar-visao
EXPOSE 10000
CMD ["python", "neuroadapt.py"]
