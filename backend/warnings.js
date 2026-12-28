export function tableWarning(elapsedMs, missingCount, totalCount) {
  if (totalCount <= 0) return null;
  const missingPercent = (missingCount / totalCount) * 100;
  if (elapsedMs >= 20 * 60 * 1000 && missingPercent >= 25) {
    return "25";
  }
  if (elapsedMs >= 10 * 60 * 1000 && missingPercent >= 50) {
    return "50";
  }
  return null;
}

export function tableWarningMessage(tableNumber, elapsedMs, missingCount, totalCount) {
  const minutes = Math.floor(elapsedMs / 60000);
  return `Bàn ${tableNumber} đang phục vụ được ${minutes} phút mà vẫn thiếu ${missingCount}/${totalCount} món`;
}
