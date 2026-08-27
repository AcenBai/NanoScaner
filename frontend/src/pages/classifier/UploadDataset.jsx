import { useEffect, useState } from "react";
import { Alert, Button, Card, Descriptions, Space, Typography } from "antd";
import request from "../../api/request";
import JobProgressBar from "../../components/JobProgressBar";
import RestoredHint from "../../components/RestoredHint";
import { useBusyProgress } from "../../hooks/useJobProgress";
import { usePersistedState } from "../../hooks/usePersistedState";

function UploadDataset() {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary, summaryRestored] = usePersistedState("ml.dataset.summary", null);
  const [errorMsg, setErrorMsg] = useState("");
  const busy = useBusyProgress(loading, "正在读取默认特征库");

  const loadSummary = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await request.get("/api/ml/dataset-summary");
      setSummary(response.data);
    } catch (error) {
      const backendMessage =
        error?.response?.data?.detail || error?.message || "读取默认特征库失败";
      setErrorMsg(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!summaryRestored) {
      loadSummary();
    }
  }, []);

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Card title="默认训练特征库">
        <Space direction="vertical" style={{ width: "100%" }}>
          <Typography.Paragraph>
            机器学习训练阶段默认使用内置特征库，不需要手动上传数据集。
          </Typography.Paragraph>
          <RestoredHint visible={summaryRestored && Boolean(summary)} />
          <Button onClick={loadSummary} loading={loading}>
            刷新默认特征库统计
          </Button>
          {errorMsg && <Alert type="error" showIcon message={errorMsg} />}
          <JobProgressBar
            active={loading}
            percent={busy.percent}
            message={busy.message}
            title="数据集加载进度"
          />
        </Space>
      </Card>

      {summary && (
        <Card title="数据集概览">
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="dataset_path">{summary.dataset_path}</Descriptions.Item>
            <Descriptions.Item label="rows">{summary.rows}</Descriptions.Item>
            <Descriptions.Item label="unique_samples">{summary.unique_samples}</Descriptions.Item>
            <Descriptions.Item label="label_counts">
              {Object.entries(summary.label_counts || {})
                .map(([key, value]) => `${key}: ${value}`)
                .join("；")}
            </Descriptions.Item>
            <Descriptions.Item label="columns">{(summary.columns || []).join(", ")}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}
    </Space>
  );
}

export default UploadDataset;
