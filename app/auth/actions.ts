"use server";

import { createClient } from "@/utils/supabase/server-admin";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { config } from "@/app/config";

// Фиксированный пароль для всех пользователей
const FIXED_PASSWORD =
  process.env.USER_FIXED_PASSWORD || "diagnostics_secure_password_123";

/**
 * Проверка авторизации и редирект на внешний сервис при необходимости
 */
export async function checkAuthAndRedirect(redirectTo = "/") {
  const supabase = createClient();

  // Проверяем текущую сессию
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Если пользователь уже авторизован — всё ок
  if (session) {
    return {
      isAuthenticated: true,
      user: session.user,
    };
  }

  // Сохраняем URL для редиректа после авторизации
  const cookieStore = await cookies();
  cookieStore.set("auth_redirect", redirectTo, {
    path: "/",
    maxAge: 60 * 10, // 10 минут
    httpOnly: true,
    sameSite: "lax",
  });

  // Формируем URL авторизации
  const callbackUrl = encodeURIComponent(config.authCallbackUrl);
  const authUrl = `${config.authServiceUrl}?callback=${callbackUrl}`;

  // Редиректим на внешний сервис
  redirect(authUrl);
}

/**
 * Обработка внешнего токена и авторизация пользователя
 */
export async function handleExternalToken(token: string) {
  console.log("Обработка внешнего токена:", token);
  if (!token) throw new Error("Token is required");

  const supabase = createClient();

  try {
    // Ищем токен в БД
    const { data: existingToken, error: tokenError } = await supabase
      .from("user_tokens")
      .select("user_id")
      .eq("external_token", token)
      .single();

    console.log("Результат проверки токена:", { existingToken, tokenError });

    let userId: string;
    let userEmail: string;

    if (existingToken) {
      // Токен найден — обновим last_used_at
      userId = existingToken.user_id;

      // Получаем email пользователя
      const { data: userData, error: userDataError } =
        await supabase.auth.admin.getUserById(userId);

      if (userDataError || !userData.user) {
        throw new Error(
          `Failed to get user data: ${userDataError?.message || "User not found"}`
        );
      }

      userEmail = userData.user.email || `user_${userId}@example.com`;
      console.log("Найден существующий пользователь:", userId, "email:", userEmail);

      await supabase
        .from("user_tokens")
        .update({ last_used_at: new Date().toISOString() })
        .eq("external_token", token);
    } else {
      // Токена нет — создаём пользователя
      console.log("Создаём нового пользователя");

      const uniqueId =
        Date.now().toString() + Math.random().toString(36).substring(2, 7);
      userEmail = `user_${uniqueId}@example.com`;

      console.log("Создаём пользователя с email:", userEmail);

      const { data: newUser, error: userError } =
        await supabase.auth.admin.createUser({
          email: userEmail,
          password: FIXED_PASSWORD,
          email_confirm: true,
        });

      if (userError) throw new Error(`Failed to create user: ${userError.message}`);
      if (!newUser?.user) throw new Error("Failed to create user: No user data returned");

      userId = newUser.user.id;
      console.log("Создан новый пользователь:", userId);

      const { error: insertError } = await supabase.from("user_tokens").insert({
        user_id: userId,
        external_token: token,
      });
      if (insertError) throw new Error(`Failed to save token: ${insertError.message}`);
    }

    // Пытаемся залогиниться «правильно»
    try {
      console.log("Авторизуемся как пользователь:", userEmail);
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: userEmail,
          password: FIXED_PASSWORD,
        });

      if (signInError) throw new Error(`Failed to sign in: ${signInError.message}`);
      if (!signInData?.session)
        throw new Error("Sign in successful but no session returned");

      console.log("Авторизация успешна, получен токен доступа");

      // Устанавливаем куки для авторизации
      const cookieStore = await cookies();

      cookieStore.set("sb-access-token", signInData.session.access_token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      });

      cookieStore.set("sb-refresh-token", signInData.session.refresh_token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      });

      // Для клиентского SDK (доступно из JS)
      cookieStore.set(
        "supabase-auth-token",
        JSON.stringify([
          signInData.session.access_token,
          signInData.session.refresh_token,
        ]),
        {
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
          httpOnly: false,
          sameSite: "lax",
        }
      );
    } catch (authError: any) {
      // Резервный путь — создать временные токены
      console.error("Ошибка авторизации:", authError);
      console.log("Пробуем альтернативный метод авторизации...");

      const accessToken = `${userId}_${Date.now()}_access`;
      const refreshToken = `${userId}_${Date.now()}_refresh`;

      const cookieStore = await cookies();

      cookieStore.set("sb-access-token", accessToken, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        httpOnly: true,
        sameSite: "lax",
      });

      cookieStore.set("sb-refresh-token", refreshToken, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        httpOnly: true,
        sameSite: "lax",
      });

      cookieStore.set(
        "supabase-auth-token",
        JSON.stringify([accessToken, refreshToken]),
        {
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
          httpOnly: false,
          sameSite: "lax",
        }
      );

      console.log("Установлены временные токены");
    }

    // Редирект после авторизации
    const cookieStore = await cookies();
    const redirectTo = cookieStore.get("auth_redirect")?.value || "/";
    console.log("Редирект на:", redirectTo);
    cookieStore.delete("auth_redirect");

    return { success: true, redirectTo };
  } catch (error: any) {
    console.error("Ошибка обработки внешнего токена:", error);
    return {
      success: false,
      error: error.message || "Failed to authenticate with external token",
    };
  }
}

/**
 * Выход из системы
 */
export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete("sb-access-token");
  cookieStore.delete("sb-refresh-token");
  cookieStore.delete("supabase-auth-token");

  return { success: true };
}

/**
 * Получение данных текущего пользователя
 */
export async function getCurrentUser() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}