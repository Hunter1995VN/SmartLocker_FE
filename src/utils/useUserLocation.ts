import { useCallback, useEffect, useState } from 'react';
import { GEO_OS_BLOCKED_HINT, classifyGeoError, watchGeoAvailability } from './geolocation';

export interface UserLatLng {
  lat: number;
  lng: number;
}

/**
 * Lấy vị trí GPS của người dùng để hiển thị cùng tủ/trạm trên bản đồ.
 * Trả về trạng thái + thông báo lỗi tiếng Việt, và hàm `locate` để người dùng bấm định vị lại.
 */
export function useUserLocation(autoLocate = true) {
  const [location, setLocation] = useState<UserLatLng | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);

  const locate = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setMessage('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setMessage(null);
        setLocating(false);
      },
      async (err) => {
        const kind = await classifyGeoError(err);
        setMessage(
          kind === 'os-blocked'
            ? GEO_OS_BLOCKED_HINT
            : kind === 'denied'
              ? 'Bạn đã chặn quyền vị trí. Hãy cho phép vị trí ở thanh địa chỉ rồi bấm "Định vị tôi".'
              : kind === 'timeout'
                ? 'Định vị quá thời gian chờ. Bấm "Định vị tôi" để thử lại.'
                : 'Không xác định được vị trí của bạn. Bấm "Định vị tôi" để thử lại.',
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, []);

  useEffect(() => {
    if (autoLocate) locate();
  }, [autoLocate, locate]);

  // Tự thử lại khi người dùng vừa cấp quyền / bật Location services.
  useEffect(() => watchGeoAvailability(() => { if (!location) locate(); }), [location, locate]);

  return { location, setLocation, locating, message, locate };
}
