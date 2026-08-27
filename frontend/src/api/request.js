import axios from "axios";

const request = axios.create({
  // Use same-origin requests in dev and rely on Vite proxy.
  // This avoids CORS/mixed-content issues in remote forwarding scenarios.
  baseURL: "/",
  timeout: 600000
});

request.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response && error.message === "Network Error") {
      error.message =
        "无法连接后端。请在服务器上另开终端运行 ./start_backend.sh，并确认 http://127.0.0.1:8000/health 可访问。";
    }
    return Promise.reject(error);
  }
);

export default request;
