// axiosClient.ts
import axios from "axios";

const axiosClient = axios.create({
  baseURL: "http://localhost:3000", // 👈 chỉnh đúng cổng BE của bạn
  headers: {
    "Content-Type": "application/json",
  },
});

// Có thể thêm interceptor để bắt lỗi hoặc tự động gắn token
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error);
    return Promise.reject(error);
  }
);

export default axiosClient;
