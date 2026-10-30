// hooks/use-notifications.ts
import { useEffect } from "react";

export function useNotifications() {
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const sendLocalNotification = (title: string, body: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/icon-192x192.png" });
    }
  };

  return { sendLocalNotification };
}