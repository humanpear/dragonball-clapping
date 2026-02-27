export function formatLastSeen(timestampMs?: number): string {
  if (!timestampMs) return "미기록";
  const diffMs = Date.now() - timestampMs;
  if (diffMs < 30_000) return "방금 전";
  if (diffMs < 60_000) return "1분 이내";
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}
