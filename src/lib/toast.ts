import { toast } from "react-toastify";
import { ApiError } from "./api";

const getErrorMessage = (error: unknown, fallback = "Something went wrong") => {
    if (error instanceof ApiError) {
        // validation error হলে প্রথমটা দেখাই
        return error.errors?.[0]?.message || error.message;
    }
    if (error instanceof Error) return error.message;
    return fallback;
};

export const showToast = {
    success: (message: string) => toast.success(message),
    error: (error: unknown, fallback?: string) => toast.error(getErrorMessage(error, fallback)),
    info: (message: string) => toast.info(message),
    warning: (message: string) => toast.warning(message),
};

export { getErrorMessage };
