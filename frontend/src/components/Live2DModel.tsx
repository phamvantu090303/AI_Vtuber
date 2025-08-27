// File: src/components/Live2DModelComponent.tsx
"use client";
import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js"; // Pixi.js v6.5.9
import { Live2DModel } from "pixi-live2d-display/cubism4";

// Comment: Interface cho props từ backend (ChatGPT/Claude/ElevenLabs).
interface Live2DModelProps {
  text?: string; // Văn bản hội thoại từ ChatGPT/Claude
  expression?: string; // Biểu cảm (ví dụ: "smile")
  phonemes?: { time: number; value: string }[]; // Dữ liệu nhép miệng từ ElevenLabs
  audioUrl?: string; // URL audio từ ElevenLabs
}

// Comment: Component hiển thị model Live2D, tích hợp toàn bộ logic khởi tạo Pixi.js và Live2D.
// - Gộp logic từ useLive2D và loadCubismCore để đơn giản hóa.
// - Nhận props từ backend để áp dụng biểu cảm và nhép miệng.
// - Dễ bảo trì nhờ comment chi tiết và cấu trúc rõ ràng.
export default function Live2DModelComponent({
  text = "",
  expression = "",
  phonemes = [],
  audioUrl = "",
}: Live2DModelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Comment: Hàm tải Cubism Core từ CDN.
  // - Tải live2dcubismcore.min.js để hỗ trợ Live2D.
  // - Không liên quan đến backend, chỉ cần tải 1 lần.
  const loadCubismCore = () => {
    return new Promise((resolve, reject) => {
      if ((window as any).Live2DCubismCore) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js";
      script.async = true;
      script.onload = () => {
        (window as any).Live2DCubismCore ? resolve(true) : reject(new Error("Cubism Core không tìm thấy"));
      };
      script.onerror = () => reject(new Error("Lỗi tải Cubism Core"));
      document.head.appendChild(script);
    });
  };

  // Comment: Hàm khởi tạo Pixi.js và model Live2D.
  // - Tích hợp backend: Nhận text, expression, phonemes, audioUrl để áp dụng nhép miệng và biểu cảm.
  // - forceCanvas: true để tránh lỗi WebGL, có thể thử xóa nếu WebGL ổn định.
  const initLive2D = async () => {
    if (!canvasRef.current) {
      console.error("Canvas không tồn tại!");
      return;
    }

    try {
      // Comment: Tải Cubism Core.
      await loadCubismCore();

      // Comment: Khởi tạo Pixi.js với Canvas renderer.
      const app = new PIXI.Application({
        view: canvasRef.current,
        width: 512,
        height: 512,
        backgroundAlpha: 0,
        antialias: true,
        autoStart: true,
        forceCanvas: true,
      });
      appRef.current = app;

      // Comment: Đăng ký Ticker cho hoạt hình Live2D.
      Live2DModel.registerTicker(PIXI.Ticker);

      // Comment: Tải model Live2D từ /public/live2d.
      const model = await Live2DModel.from("/live2d/Nontan_001_IMPORT.model3.json");

      if (model) {
        // Comment: Cấu hình model (vị trí, tỷ lệ, thứ tự hiển thị).
        model.x = app.screen.width / 2;
        model.y = app.screen.height * 0.8;
        model.anchor.set(0.5, 1);
        model.scale.set(0.5);
        model.zIndex = 1;
        app.stage.sortableChildren = true;
        app.stage.addChild(model);

        // Comment: Debug tải model.
        model.once("modelLoaded", () => {
          console.log("Tải model thành công!", {
            textures: model.textures,
            size: { width: model.width, height: model.height },
          });
          app.render();
        });

        // Comment: Áp dụng biểu cảm từ backend (ChatGPT/Claude).
        if (expression) {
          model.expressionManager?.startExpression(expression);
        }

        // Comment: Nhép miệng dựa trên phonemes từ ElevenLabs.
        if (phonemes.length > 0 && audioRef.current) {
          app.ticker.add(() => {
            if (!audioRef.current) return;
            const currentTime = audioRef.current.currentTime;
            const phoneme = phonemes.find((p) => p.time >= currentTime && p.time < currentTime + 0.1);
            model.internalModel.coreModel.setParameterValueById(
              "ParamMouthOpenY",
              phoneme ? 1 : 0
            );
          });
        } else if (text) {
          // Comment: Fallback nhép miệng đơn giản nếu không có phonemes.
          const duration = text.length * 100;
          const startTime = Date.now();
          app.ticker.add(() => {
            const elapsed = Date.now() - startTime;
            if (elapsed > duration) return;
            const mouthValue = Math.sin((elapsed / duration) * Math.PI * 6) * 0.5 + 0.5;
            model.internalModel.coreModel.setParameterValueById("ParamMouthOpenY", mouthValue);
          });
        }
      } else {
        console.error("Model Live2D không hợp lệ!");
      }

      // Comment: Thêm sprite thử nghiệm để kiểm tra renderer.
      const testSprite = PIXI.Sprite.from("https://i.imgur.com/1gY8nOc.png");
      testSprite.x = app.screen.width / 2;
      testSprite.y = app.screen.height / 2;
      testSprite.anchor.set(0.5);
      testSprite.zIndex = 0;
      app.stage.addChild(testSprite);
    } catch (error) {
      console.error("Lỗi khởi tạo Pixi.js hoặc Live2D:", error);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Comment: Khởi tạo Live2D khi component mount.
    const start = async () => {
      if (!isMounted) return;
      await initLive2D();
    };
    start();

    // Comment: Phát audio từ ElevenLabs nếu có audioUrl.
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.play().catch((error) => console.error("Lỗi phát audio:", error));
    }

    // Comment: Dọn dẹp khi component unmount để tránh rò rỉ bộ nhớ.
    return () => {
      isMounted = false;
      if (appRef.current) {
        try {
          appRef.current.ticker.stop();
          appRef.current.destroy(true, { children: true, texture: true, baseTexture: true });
          appRef.current = null;
        } catch (error) {
          console.error("Lỗi hủy Pixi.js:", error);
        }
      }
    };
  }, [text, expression, phonemes, audioUrl]);

  return (
    // Comment: Canvas hiển thị model Live2D và sprite. Audio element để phát âm thanh từ ElevenLabs.
    <div style={{ position: "relative", width: 512, height: 512, overflow: "hidden" }}>
      <canvas
        ref={canvasRef}
        id="live2d-canvas"
        width={512}
        height={512}
        style={{ background: "transparent", display: "block" }}
      />
      <audio ref={audioRef} />
    </div>
  );
}