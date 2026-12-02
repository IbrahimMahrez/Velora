import axios from "axios";
import * as SecureStore from "expo-secure-store";

// عنوان السيرفر المحلي.
// غيّر IP جهازك في ملف .env (EXPO_PUBLIC_API_URL)
// أندرويد إموليتر: http://10.0.2.2:8000
// أيفون / جهاز فيزيائي على نفس الواي فاي: http://<IP الكمبيوتر>:8000
const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.196:8000";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// إضافة التوكن تلقائياً لكل طلب
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync("velora_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// التعامل مع انتهاء صلاحية التوكن
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync("velora_token");
    }
    return Promise.reject(error);
  }
);

// رفع multipart/form-data (صور مثلاً) باستخدام fetch مباشرةً
// لأنه الطريقة الأضمن في React Native لنقل الملفات
export const apiUpload = async (path, formData) => {
  const token = await SecureStore.getItemAsync("velora_token");
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // متحددش Content-Type — لازم الـ boundary يتظبط تلقائياً
    },
    body: formData,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // الاستجابة مش JSON
  }
  if (!res.ok) {
    const message = data?.message || data?.error || `Upload failed (${res.status})`;
    const error = new Error(message);
    error.response = { status: res.status, data };
    throw error;
  }
  return { status: res.status, data };
};

export default api;
