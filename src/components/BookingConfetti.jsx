import { useEffect } from "react";
import confetti from "canvas-confetti";

export default function BookingConfetti() {
  useEffect(() => {
    const burst = () => {
      confetti({
        particleCount: 120,
        spread: 90,
        startVelocity: 45,
        origin: { x: 0.5, y: 0.55 },
        colors: ["#f5c518", "#FFD700", "#ffffff", "#ff9800"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });

      confetti({
        particleCount: 60,
        angle: 60,
        spread: 65,
        origin: { x: 0, y: 0.7 },
        colors: ["#f5c518", "#FFD700", "#ffffff"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });

      confetti({
        particleCount: 60,
        angle: 120,
        spread: 65,
        origin: { x: 1, y: 0.7 },
        colors: ["#f5c518", "#FFD700", "#ffffff"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    };

    const timer = setTimeout(burst, 200);

    return () => {
      clearTimeout(timer);
      confetti.reset();
    };
  }, []);

  return null;
}