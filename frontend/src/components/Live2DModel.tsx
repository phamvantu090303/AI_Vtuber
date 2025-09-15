// File: src/components/Live2DModelComponent.tsx
"use client";
import { useEffect, useRef } from "react";
import * as PIXI from "pixi.js"; // Pixi.js v6.5.9
import { Live2DModel } from "pixi-live2d-display/cubism4";

interface Live2DModelProps {
  text?: string;
  expression?: string;
  phonemes?: { time: number; value: string }[];
  audioUrl?: string;
}

export default function Live2DModelComponent({
  text = "",
  expression = "",
  phonemes = [],
  audioUrl = "",
}: Live2DModelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const modelRef = useRef<InstanceType<typeof Live2DModel> | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const loadCubismCore = () => {
    return new Promise((resolve, reject) => {
      if ((window as any).Live2DCubismCore) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src =
        "https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js";
      script.async = true;
      script.onload = () => {
        (window as any).Live2DCubismCore
          ? resolve(true)
          : reject(new Error("Cubism Core không tìm thấy"));
      };
      script.onerror = () => reject(new Error("Lỗi tải Cubism Core"));
      document.head.appendChild(script);
    });
  };

  // ✅ Init chỉ 1 lần
  useEffect(() => {
    let isMounted = true;

    const initLive2D = async () => {
      if (!canvasRef.current) return;

      try {
        await loadCubismCore();

        const app = new PIXI.Application({
          view: canvasRef.current,
          width: 512,
          height: 512,
          backgroundAlpha: 0,
          antialias: true,
          autoStart: true,
          // ❌ bỏ forceCanvas để dùng WebGLRenderer
        });
        appRef.current = app;

        Live2DModel.registerTicker(PIXI.Ticker);

        const model = await Live2DModel.from(
          "/live2d/Nontan_001_IMPORT.model3.json"
        );

        if (!isMounted) return;

        model.x = app.screen.width / 2;
        model.y = app.screen.height * 0.8;
        model.anchor.set(0.5, 1);
        model.scale.set(0.5);
        app.stage.addChild(model);
        modelRef.current = model;

        model.once("modelLoaded", () => {
          console.log("Tải model thành công!");
        });
      } catch (err) {
        console.error("Lỗi khởi tạo Pixi.js hoặc Live2D:", err);
      }
    };

    initLive2D();

    return () => {
      isMounted = false;
      if (appRef.current) {
        appRef.current.destroy(true, {
          children: true,
          texture: true,
          baseTexture: true,
        });
        appRef.current = null;
        modelRef.current = null;
      }
    };
  }, []); // ✅ chạy 1 lần

  // ✅ Update biểu cảm khi props thay đổi
  useEffect(() => {
    if (modelRef.current && expression) {
      modelRef.current.expressionManager?.startExpression(expression);
    }
  }, [expression]);

  // ✅ Nhép miệng & audio
  useEffect(() => {
    if (!modelRef.current || !appRef.current) return;

    const model = modelRef.current;
    const app = appRef.current;

    if (phonemes.length > 0 && audioRef.current) {
      const ticker = () => {
        const currentTime = audioRef.current?.currentTime ?? 0;
        const phoneme = phonemes.find(
          (p) => p.time >= currentTime && p.time < currentTime + 0.1
        );
        model.internalModel.coreModel.setParameterValueById(
          "ParamMouthOpenY",
          phoneme ? 1 : 0
        );
      };
      app.ticker.add(ticker);
      return () => app.ticker.remove(ticker);
    } else if (text) {
      const duration = text.length * 100;
      const startTime = Date.now();
      const ticker = () => {
        const elapsed = Date.now() - startTime;
        if (elapsed > duration) return;
        const mouthValue =
          Math.sin((elapsed / duration) * Math.PI * 6) * 0.5 + 0.5;
        model.internalModel.coreModel.setParameterValueById(
          "ParamMouthOpenY",
          mouthValue
        );
      };
      app.ticker.add(ticker);
      return () => {
    app.ticker.remove(ticker);
  };
    }
  }, [text, phonemes]);

  // ✅ Audio
  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current
        .play()
        .catch((err) => console.error("Lỗi phát audio:", err));
    }
  }, [audioUrl]);

  return (
    <div style={{ position: "relative", width: 512, height: 512 }}>
      <canvas
        ref={canvasRef}
        width={512}
        height={512}
        style={{ background: "transparent", display: "block" }}
      />
      <audio ref={audioRef} />
    </div>
  );
}
