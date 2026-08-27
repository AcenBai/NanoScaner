import { Alert } from "antd";

function RestoredHint({ visible, text = "已恢复上次样本的处理痕迹，可继续查看或重新执行。" }) {
  if (!visible) {
    return null;
  }
  return <Alert type="info" showIcon message={text} />;
}

export default RestoredHint;
