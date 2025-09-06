FROM node:18-alpine

WORKDIR /app

# Копируем package.json
COPY package.json ./

# Устанавливаем зависимости с флагом --legacy-peer-deps
RUN npm install --legacy-peer-deps

# Копируем остальные файлы проекта
COPY . .

# Устанавливаем переменные окружения
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Устанавливаем серверные переменные окружения
ARG SUPABASE_URL
ARG SUPABASE_ANON_KEY
ARG DADATA_API_KEY
ARG SUPABASE_SERVICE_ROLE_KEY
ARG USER_FIXED_PASSWORD
ARG AUTH_SERVICE_URL

# Устанавливаем только необходимые PUBLIC_ переменные окружения
ARG NEXT_PUBLIC_YANDEX_METRIKA_ID
ARG NEXT_PUBLIC_APP_URL

# Устанавливаем серверные переменные окружения
ENV SUPABASE_URL=$SUPABASE_URL
ENV SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
ENV DADATA_API_KEY=$DADATA_API_KEY
ENV SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY
ENV USER_FIXED_PASSWORD=$USER_FIXED_PASSWORD
ENV AUTH_SERVICE_URL=$AUTH_SERVICE_URL

# Устанавливаем только необходимые клиентские PUBLIC_ переменные окружения
ENV NEXT_PUBLIC_YANDEX_METRIKA_ID=$NEXT_PUBLIC_YANDEX_METRIKA_ID
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL

# Выводим переменные окружения для отладки сборки
RUN echo "SUPABASE_URL: $SUPABASE_URL" && \
    echo "SUPABASE_ANON_KEY: $SUPABASE_ANON_KEY (первые 10 символов)" && \
    echo "USER_FIXED_PASSWORD: $USER_FIXED_PASSWORD" && \
    echo "NEXT_PUBLIC_YANDEX_METRIKA_ID: $NEXT_PUBLIC_YANDEX_METRIKA_ID" && \
    echo "NEXT_PUBLIC_APP_URL: $NEXT_PUBLIC_APP_URL"

# Собираем приложение
RUN npm run build

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["npm", "start"]
