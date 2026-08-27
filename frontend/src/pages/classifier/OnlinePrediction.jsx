import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, Descriptions, Select, Space, Typography, message } from "antd";
import request from "../../api/request";
import JobProgressBar from "../../components/JobProgressBar";
import RestoredHint from "../../components/RestoredHint";
import { createJobId, useJobProgress } from "../../hooks/useJobProgress";
import { usePersistedState } from "../../hooks/usePersistedState";

function OnlinePrediction() {
  const [models, setModels] = useState([]);
  const [signals, setSignals] = useState([]);
  const [runId, setRunId] = usePersistedState("ml.predict.runId", "");
  const [positiveUid, setPositiveUid] = usePersistedState("ml.predict.positiveUid", "");
  const [negativeUid, setNegativeUid] = usePersistedState("ml.predict.negativeUid", "");
  const [predicting, setPredicting] = useState(false);
  const [result, setResult, resultRestored] = usePersistedState("ml.predict.result", null);
  const [errorMsg, setErrorMsg] = useState("");
  const [jobId, setJobId] = useState("");
  const progress = useJobProgress(jobId, predicting);

  const positiveSignals = useMemo(
    () => signals.filter((item) => item.pressure_type === "positive"),
    [signals]
  );
  const negativeSignals = useMemo(
    () => signals.filter((item) => item.pressure_type === "negative"),
    [signals]
  );

  const selectedPositive = positiveSignals.find((item) => item.signal_uid === positiveUid);
  const selectedNegative = negativeSignals.find((item) => item.signal_uid === negativeUid);
  const sampleMismatch =
    selectedPositive?.sample_uid &&
    selectedNegative?.sample_uid &&
    selectedPositive.sample_uid !== selectedNegative.sample_uid;

  const loadInitialData = async () => {
    try {
      const [modelsResp, signalsResp] = await Promise.all([
        request.get("/api/ml/models"),
        request.get("/api/features/processed-signals")
      ]);
      const modelList = modelsResp.data?.models || [];
      setModels(modelList);
      if (!runId && modelList.length > 0) {
        setRunId(modelList[0].run_id);
      }
      setSignals(signalsResp.data?.signals || []);
    } catch (error) {
      const backendMessage =
        error?.response?.data?.detail || error?.message || "初始化在线预测页面失败";
      setErrorMsg(backendMessage);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const onSelectPositive = (value) => {
    const uid = value || "";
    setPositiveUid(uid);
    const selected = positiveSignals.find((item) => item.signal_uid === uid);
    if (!selected?.sample_uid) {
      return;
    }
    const paired = negativeSignals.find((item) => item.sample_uid === selected.sample_uid);
    if (paired) {
      setNegativeUid(paired.signal_uid);
    }
  };

  const onPredict = async () => {
    if (!runId) {
      message.error("请先选择 run_id");
      return;
    }
    if (!positiveUid || !negativeUid) {
      message.error("请同时选择正压文件和负压文件。");
      return;
    }
    if (sampleMismatch) {
      message.error("正负压必须来自同一个 sample_uid。");
      return;
    }

    const nextJobId = createJobId();
    setJobId(nextJobId);
    setPredicting(true);
    setErrorMsg("");
    try {
      const response = await request.post("/api/ml/predict", {
        run_id: runId,
        positive_signal_uid: positiveUid,
        negative_signal_uid: negativeUid,
        job_id: nextJobId
      });
      setResult(response.data);
      message.success("预测完成");
    } catch (error) {
      const backendMessage =
        error?.response?.data?.detail || error?.message || "预测失败";
      setErrorMsg(backendMessage);
      message.error(backendMessage);
    } finally {
      setPredicting(false);
    }
  };

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Card title="在线预测">
        <Space direction="vertical" style={{ width: "100%" }}>
          <Typography.Paragraph>
            模型训练用的是正压特征与负压 `_minus` 特征拼接后的向量。预测时请选择同一个样本的一份正压文件和一份负压文件，系统会分别提特征再拼接后推理。
          </Typography.Paragraph>
          <RestoredHint visible={resultRestored && Boolean(result)} />
          <Select
            style={{ width: 420 }}
            value={runId || undefined}
            placeholder="请选择已训练模型 run_id"
            onChange={setRunId}
            options={models.map((item) => ({
              value: item.run_id,
              label: `${item.run_id} (${item.created_at || "unknown"})`
            }))}
          />
          <Select
            showSearch
            style={{ width: 420 }}
            value={positiveUid || undefined}
            placeholder="请选择正压文件（pressure_type=positive）"
            optionFilterProp="label"
            onChange={onSelectPositive}
            options={positiveSignals.map((item) => ({
              value: item.signal_uid,
              label: `${item.signal_uid}  /  ${item.sample_uid || "unknown sample"}`
            }))}
          />
          <Select
            showSearch
            style={{ width: 420 }}
            value={negativeUid || undefined}
            placeholder="请选择负压文件（pressure_type=negative）"
            optionFilterProp="label"
            onChange={(value) => setNegativeUid(value || "")}
            options={negativeSignals.map((item) => ({
              value: item.signal_uid,
              label: `${item.signal_uid}  /  ${item.sample_uid || "unknown sample"}`
            }))}
          />
          {positiveSignals.length === 0 || negativeSignals.length === 0 ? (
            <Alert
              type="warning"
              showIcon
              message="需要同时有已预处理的正压和负压文件。请先在上传/预处理里补齐另一个压模态。"
            />
          ) : null}
          {sampleMismatch ? (
            <Alert
              type="error"
              showIcon
              message={`正负压不属于同一个样本：${selectedPositive.sample_uid} vs ${selectedNegative.sample_uid}`}
            />
          ) : null}
          <Button type="primary" loading={predicting} onClick={onPredict}>
            拼接特征并预测
          </Button>
          {errorMsg && <Alert type="error" showIcon message={errorMsg} />}
        </Space>
      </Card>

      <JobProgressBar
        active={predicting}
        percent={progress.percent}
        message={progress.message || "正在提取并拼接正负压特征"}
        title="预测进度"
      />

      {result && (
        <Card title="预测结果">
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="run_id">{result.run_id}</Descriptions.Item>
            <Descriptions.Item label="sample_uid">{result.sample_uid || "-"}</Descriptions.Item>
            <Descriptions.Item label="positive_signal_uid">
              {result.positive_signal_uid || "-"}
            </Descriptions.Item>
            <Descriptions.Item label="negative_signal_uid">
              {result.negative_signal_uid || "-"}
            </Descriptions.Item>
            <Descriptions.Item label="pred_index">{result.pred_index}</Descriptions.Item>
            <Descriptions.Item label="pred_label">{result.pred_label}</Descriptions.Item>
            <Descriptions.Item label="probabilities">
              {(result.probabilities || []).join(", ")}
            </Descriptions.Item>
            <Descriptions.Item label="status">{result.status}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}
    </Space>
  );
}

export default OnlinePrediction;
