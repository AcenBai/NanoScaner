import { Card, Progress, Typography } from "antd";

function JobProgressBar({
  active,
  percent = 0,
  message = "处理中...",
  title = "任务进度"
}) {
  if (!active) {
    return null;
  }

  const safePercent = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));

  return (
    <Card title={title}>
      <Progress percent={safePercent} status={safePercent >= 100 ? "success" : "active"} />
      <Typography.Text>{message}</Typography.Text>
    </Card>
  );
}

export default JobProgressBar;
