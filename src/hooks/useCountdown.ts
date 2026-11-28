import { useCallback, useEffect, useState } from "react";

// OTP resend-এর জন্য সেকেন্ড গোনা
export const useCountdown = (initial = 0) => {
    const [seconds, setSeconds] = useState(initial);

    useEffect(() => {
        if (seconds <= 0) return;
        const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [seconds]);

    const start = useCallback((value: number) => setSeconds(value), []);

    return { seconds, start, isRunning: seconds > 0 };
};
