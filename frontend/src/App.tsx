// File: src/App.tsx
import { useState } from "react";
import Live2DModelComponent from "./components/Live2DModel";
import axiosClient from "./axiosClient";

export default function App() {
  const [input, setInput] = useState("");
  const [data, setData] = useState({ text: "", expression: "", phonemes: [], audioUrl: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axiosClient.post("/chat/conversation", {
        input,
      });
      console.log("Kết quả từ API:", response.data);
      const result = response.data;
      setData(result);
    } catch (error) {
      console.error("Lỗi gọi API:", error);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit">Gửi</button>
      </form>
      <Live2DModelComponent
        text={data.text}
        expression={data.expression}
        phonemes={data.phonemes}
        audioUrl={data.audioUrl}
      />
    </div>
  );
}